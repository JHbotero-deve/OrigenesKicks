import type { DetailedHTMLProps, HTMLAttributes } from 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & {
          src?: string;
          poster?: string;
          alt?: string;
          'auto-rotate'?: boolean | string;
          'rotation-per-second'?: string;
          'camera-controls'?: boolean | string;
          ar?: boolean | string;
          'ar-modes'?: string;
          'shadow-intensity'?: string;
          'shadow-softness'?: string;
          'environment-image'?: string;
          'environment-intensity'?: string;
          'interaction-prompt'?: string;
          exposure?: string;
          'touch-action'?: string;
          'camera-orbit'?: string;
          reveal?: string;
          loading?: string;
        },
        HTMLElement
      >;
    }
  }
}
