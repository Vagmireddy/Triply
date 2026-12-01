import Lottie from 'lottie-react';

// Minimal clean vector pulse/compass Lottie JSON animation for loading / success / empty feedback
const compassPulseAnimation = {
  v: '5.7.4',
  fr: 30,
  ip: 0,
  op: 60,
  w: 120,
  h: 120,
  nm: 'TriplyPulse',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'Ring',
      sr: 1,
      ks: {
        o: { a: 1, k: [{ t: 0, s: [80] }, { t: 45, s: [0] }, { t: 60, s: [0] }] },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 1, k: [{ t: 0, s: [40, 40, 100] }, { t: 45, s: [110, 110, 100] }, { t: 60, s: [110, 110, 100] }] },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [80, 80] },
          nm: 'Ellipse',
        },
        {
          ty: 'st',
          c: { a: 0, k: [0.208, 0.416, 0.902, 1] },
          o: { a: 0, k: 100 },
          w: { a: 0, k: 4 },
          nm: 'Stroke',
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'Core',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 1, k: [{ t: 0, s: [90, 90, 100] }, { t: 30, s: [105, 105, 100] }, { t: 60, s: [90, 90, 100] }] },
      },
      shapes: [
        {
          ty: 'el',
          p: { a: 0, k: [0, 0] },
          s: { a: 0, k: [28, 28] },
          nm: 'Dot',
        },
        {
          ty: 'fl',
          c: { a: 0, k: [0.208, 0.416, 0.902, 1] },
          o: { a: 0, k: 100 },
          nm: 'Fill',
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
  ],
};

export default function LottieStatus({ className = 'w-20 h-20' }: { className?: string }) {
  return <Lottie animationData={compassPulseAnimation} loop className={className} />;
}
