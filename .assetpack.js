import { pixiPipes } from '@assetpack/core/pixi';

/**
 * Official PixiJS v8 AssetPack pipeline.
 * Run `npm run assets:pack` to compress images (PNG + WebP), pack `{tps}` folders
 * into texture atlases, and generate `public/assets-packed/manifest.json`.
 */
export default {
  entry: './public/assets',
  output: './public/assets-packed',
  pipes: [
    ...pixiPipes({
      cacheBust: false,
      resolutions: { default: 1 },
      compression: {
        jpg: false,
        png: true,
        webp: true,
        avif: false,
      },
      texturePacker: {
        texturePacker: {
          padding: 2,
          allowTrim: true,
          allowRotation: false,
          removeFileExtension: false,
        },
      },
      manifest: {
        output: './public/assets-packed/manifest.json',
        createShortcuts: true,
      },
    }),
  ],
};
