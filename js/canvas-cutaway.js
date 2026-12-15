import { sliceOutline } from './outline.js';

import {
  colours,
  dripColours
} from './config.js';

import { writingColour } from './lettering.js';

export function drawCanvasCutaway(
  ctx,
  state,
  profile,
  progress,
  view,
  ball
) {
  const {
    angle,
    centre,
    pitch,
    vertical
  } = view;

  const a = state.appearance;

  const icing =
    a.icingColour || colours[state.colour];

  const glaze =
    dripColours[state.finish] &&
    (a.dripColour || dripColours[state.finish]);

  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  const faces = [];

  let group = 0;

  const contour = sliceOutline(state.shape);

  const shift = 82 * progress;

  // ========================================
  // PROJECTION
  // ========================================

  const project = p => ({
    u: 300 + p.x * cos - p.z * sin,

    v:
      p.y +
      (p.z * cos + p.x * sin) * pitch,

    depth:
      (p.z * cos + p.x * sin) * vertical +
      p.y * pitch / vertical
  });

  function path(points) {
    ctx.beginPath();

    points.forEach((p, i) => {
      if (i) {
        ctx.lineTo(p.u, p.v);
      } else {
        ctx.moveTo(p.u, p.v);
      }
    });

    ctx.closePath();
  }

  // ========================================
  // SURFACE RENDERING
  // ========================================

  function polygon(
    vertices,
    colour,
    shade = 0,
    crumb = false,
    after,
    order = 0
  ) {
    const points = vertices.map(project);

    faces.push({
      group,
      order,

      depth:
        points.reduce(
          (sum, p) => sum + p.depth,
          0
        ) / points.length,

      draw() {
        path(points);

        const rgb = colour
          .match(/[a-f\d]{2}/gi)
          ?.map(hex => parseInt(hex, 16));

        ctx.fillStyle =
          shade && rgb?.length === 3
            ? `rgb(${rgb.map(
                (v, i) => Math.round(
                  v * (1 - shade) +
                  [45, 24, 25][i] * shade
                )
              ).join(',')})`
            : colour;

        ctx.fill();

        if (!crumb && shade >= 0) {
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }

        // Subtle sponge texture.
        if (crumb) {
          ctx.save();
          ctx.clip();

          const xs = points.map(p => p.u);
          const ys = points.map(p => p.v);

          const left = Math.min(...xs);
          const top = Math.min(...ys);

          const width =
            Math.max(...xs) - left;

          const height =
            Math.max(...ys) - top;

          let seed = 173;

          for (
            let i = 0;
            i < Math.ceil(width * height / 85);
            i++
          ) {
            seed = (
              Math.imul(seed, 1664525) +
              1013904223
            ) >>> 0;

            const x =
              left + (seed % 1000) / 1000 * width;

            seed = (
              Math.imul(seed, 1664525) +
              1013904223
            ) >>> 0;

            const y =
              top + (seed % 1000) / 1000 * height;

            ctx.fillStyle =
              i % 3
                ? '#fff4da35'
                : '#351e252e';

            ctx.fillRect(x, y, 1.1, 0.7);
          }

          ctx.restore();
        }

        after?.(points);
      }
    });
  }

  function dot(
    point,
    size,
    colour,
    aspect = 1
  ) {
    const p = project(point);

    faces.push({
      group,
      order: 4,
      depth: p.depth + 0.1,

      draw: () =>
        ball(
          p.u,
          p.v,
          size,
          colour,
          aspect
        )
    });
  }

  // ========================================
  // TIER DIMENSIONS
  // ========================================

  const two = state.tiers === 'Two';

  const tiers = [
    {
      r: 159,
      bottom: centre,
      h: two ? 87 : 111
    }
  ];

  if (two) {
    tiers.push({
      r: 108,
      bottom: centre - 87 * vertical,
      h: 83
    });
  }

  tiers.forEach(({ r, bottom, h }, tier) => {

    const top = bottom - h * vertical;

    for (const moving of [false, true]) {

      group =
        (
          (cos + sin >= 0 ? moving : !moving)
            ? 2
            : 0
        ) + tier;

      const offset = moving ? shift : 0;

      const point = (p, y) => ({
        x: r * p.x + offset,
        z: r * p.z + offset,
        y
      });

      const origin = y => ({
        x: offset,
        z: offset,
        y
      });

      const arc = moving
        ? contour.moving
        : contour.fixed;

      const from = arc[0];
      const to = arc.at(-1);

      const inPiece = p =>
        (p.x > 0 && p.z >= 0) === moving;

      // ====================================
      // EXTERIOR ICING
      // ====================================

      for (let i = 0; i < arc.length - 1; i++) {

        const dx =
          arc[i + 1].x - arc[i].x;

        const dz =
          arc[i + 1].z - arc[i].z;

        const length = Math.hypot(dx, dz);

        if (length < 1e-8) continue;

        const facing =
          (dz * sin - dx * cos) / length;

        if (facing <= 0) continue;

        const vertices = [
          point(arc[i], top),
          point(arc[i + 1], top),
          point(arc[i + 1], bottom),
          point(arc[i], bottom)
        ];

        polygon(
          vertices,
          icing,
          0.05 + 0.16 * (1 - facing)
        );

        // ==================================
        // GANACHE AND DRIPS
        // ==================================

        if (glaze) {

          const depth = ({ along }) => {
            const theta = along * Math.PI * 2;

            const n = tier ? 17 : 24;

            let length =
              0.054 +
              0.008 * Math.cos(theta * 8);

            for (let j = 0; j < n; j++) {
              const centre =
                (
                  j + 0.5 +
                  0.23 * Math.sin(j * 17 + tier)
                ) / n * Math.PI * 2;

              const d = Math.atan2(
                Math.sin(theta - centre),
                Math.cos(theta - centre)
              );

              const w =
                (
                  0.105 +
                  0.036 * Math.sin(j * 7.13)
                ) / n * Math.PI * 2;

              length +=
                (
                  0.12 +
                  0.27 *
                  Math.abs(
                    Math.cos(j * 1.97 + tier)
                  )
                ) *
                (
                  0.8 * Math.exp(-((d / w) ** 2)) +
                  0.2 * Math.exp(-0.16 * (d / w) ** 2)
                );
            }

            return top + length * h * vertical;
          };

          polygon(
            [
              point(arc[i], top - 0.3),
              point(arc[i + 1], top - 0.3),

              point(
                arc[i + 1],
                depth(arc[i + 1])
              ),

              point(
                arc[i],
                depth(arc[i])
              )
            ],
            glaze,
            0.04,
            false,
            null,
            1
          );
        }
      }

      // ====================================
      // INTERIOR FLAVOUR LAYERS
      // ====================================

      for (
        const [edge, sign] of [
          [from, 1],
          [to, -1]
        ]
      ) {

        const facing =
          sign * (
            edge.z * sin -
            edge.x * cos
          );

        if (facing <= 0.0001) continue;

        const sizes =
          profile.bands.length === 2
            ? [0.06, 0.94]
            : [
                0.26,
                0.055,
                0.055,
                0.26,
                0.055,
                0.055,
                0.26
              ];

        let y = top;

        profile.bands.forEach((part, index) => {

          const next =
            y + sizes[index] * h * vertical;

          polygon(
            [
              origin(y),
              point(edge, y),
              point(edge, next),
              origin(next)
            ],
            profile.parts[part].colour,
            0.07,
            part === 0,
            null,
            2
          );

          y = next;
        });
      }

      // ====================================
      // TOP SURFACE AND MESSAGE
      // ====================================

      const topVertices = [
        origin(top),
        ...arc.map(p => point(p, top))
      ];

      polygon(
        topVertices,
        glaze || icing,
        0,
        false,

        points => {
          ctx.save();

          path(points);
          ctx.clip();

          const light =
            ctx.createLinearGradient(
              300 - r,
              top - r * pitch,
              300 + r,
              top + r * pitch
            );

          light.addColorStop(0, '#ffffff45');
          light.addColorStop(1, '#ffffff00');

          ctx.fillStyle = light;
          ctx.fill();

          if (
            tier === tiers.length - 1 &&
            state.message
          ) {
            const p = project(origin(top));

            ctx.translate(p.u, p.v);

            ctx.scale(
              1,
              Math.max(0.58, pitch)
            );

            ctx.font = 'italic 24px Georgia, serif';

            ctx.textBaseline = 'middle';
            ctx.textAlign = 'center';

            ctx.fillStyle = writingColour(state);

            ctx.fillText(
              state.message,
              0,
              0,
              r * 1.36
            );
          }

          ctx.restore();
        },

        3
      );

      // ====================================
      // PIPING
      // ====================================

      if (state.finish === 'Piping') {

        for (
          const [i, p] of contour.piping.entries()
        ) {

          if (!inPiece(p)) continue;

          dot(
            point(p, top),
            9.5,
            a.pipingColour || icing,
            0.89
          );

          const before =
            contour.piping[(i + 49) % 50];

          const after =
            contour.piping[(i + 1) % 50];

          const facing =
            (after.z - before.z) * sin -
            (after.x - before.x) * cos;

          if (
            (
              state.shape === 'Heart'
                ? facing
                : -facing
            ) > 1e-6
          ) {
            dot(
              point(p, bottom - 4),
              5.6,
              a.pipingColour || icing,
              0.8
            );
          }
        }
      }

      // ====================================
      // CUSTOMER DECORATIONS
      // ====================================

      state.placements.forEach(p => {

        if (
          p.tier !== tier ||
          !inPiece(p)
        ) {
          return;
        }

        if (
          p.surface === 'side' &&
          p.x * sin + p.z * cos <= 0
        ) {
          return;
        }

        const world = {
          x: p.x * r + offset,
          z: p.z * r + offset,

          y:
            top +
            h * vertical * (1 - (p.y ?? 1))
        };

        const screen = project(world);

        faces.push({
          group,
          order: 4,
          depth: screen.depth + 0.2,

          draw() {
            ctx.save();

            ctx.translate(
              screen.u,
              screen.v
            );

            if (p.type === 'Cherries') {

              ball(
                0,
                -6,
                11,
                a.cherryColour || '#8f1223'
              );

              ctx.beginPath();
              ctx.moveTo(0, -13);

              ctx.quadraticCurveTo(
                0,
                -24,
                9,
                -27
              );

              ctx.strokeStyle = '#51491e';
              ctx.lineWidth = 1.8;
              ctx.stroke();

            } else if (p.type === 'Candles') {

              ctx.fillStyle =
                a.candleColour || '#fff0cf';

              ctx.fillRect(
                -4,
                -5 - vertical * 35,
                8,
                6 + vertical * 35
              );

              ctx.fillStyle = '#43262f';

              ctx.fillRect(
                -1,
                -10 - vertical * 35,
                2,
                7
              );

            } else if (p.type === 'Sprinkles') {

              for (const c of [
                '#ce473c',
                '#f7ef9c',
                '#47999b',
                '#d590d8',
                '#783b55'
              ]) {

                ctx.rotate(1.257);

                ctx.fillStyle =
                  a.sprinkleColour || c;

                ctx.fillRect(
                  -3,
                  -7,
                  6,
                  2.5
                );
              }

            } else {

              ball(
                0,
                0,
                4.6,
                a.pearlColour || '#fff2db'
              );
            }

            ctx.restore();
          }
        });
      });
    }
  });

  // Draw surfaces in their correct visual order.
  faces.sort(
    (a, b) =>
      a.group - b.group ||
      a.order - b.order ||
      a.depth - b.depth
  ).forEach(face => face.draw());
}