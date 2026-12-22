// The printed pictures the inner pages use, all from public/assets/home. Each has a phone size
// (-m) except the owners. "fit" tells PageTop how the picture meets the edges of the page.
export type Pose = {
  file: string;
  width: number;
  height: number;
  /** Width of the -m file, when there is one. */
  small?: number;
  /** stand: overlaps the paper below. head: peeks over it. arm/arm-left: runs off that side of the page. */
  fit: 'stand' | 'head' | 'arm' | 'arm-left';
};

export const poses = {
  mood: { file: 'd2-mood', width: 460, height: 554, small: 300, fit: 'stand' },
  think: { file: 'd2-think', width: 460, height: 554, small: 300, fit: 'stand' },
  inspector: { file: 'd2-owner-inspector', width: 392, height: 648, fit: 'stand' },
  on: { file: 'd2-head-on', width: 620, height: 525, small: 360, fit: 'head' },
  wait: { file: 'd2-head-wait', width: 620, height: 525, small: 360, fit: 'head' },
  done: { file: 'd2-head-done', width: 620, height: 525, small: 360, fit: 'head' },
  phone: { file: 'd2-arm-phone', width: 1200, height: 882, small: 800, fit: 'arm' },
  mail: { file: 'd2-arm-mail', width: 1200, height: 688, small: 800, fit: 'arm' },
  paper: { file: 'd2-arm-paper', width: 1200, height: 804, small: 800, fit: 'arm-left' },
  calendar: { file: 'd2-arm-cal', width: 1200, height: 798, small: 800, fit: 'arm-left' },
} as const satisfies Record<string, Pose>;

export type PoseName = keyof typeof poses;

export const artUrl = (file: string) => `/assets/home/${file}`;

const sizes: Record<Pose['fit'], string> = {
  stand: '(max-width:700px) 34vw, 230px',
  head: '(max-width:700px) 62vw, (min-width:1560px) 468px, 30vw',
  arm: '(max-width:700px) 86vw, (min-width:1560px) 640px, 41vw',
  'arm-left': '(max-width:700px) 86vw, (min-width:1560px) 640px, 41vw',
};

export function poseImage(name: PoseName) {
  const pose: Pose = poses[name];
  const full = artUrl(`${pose.file}.webp`);
  const small = artUrl(`${pose.file}-m.webp`);
  return {
    fit: pose.fit,
    src: pose.small ? small : full,
    srcset: pose.small ? `${small} ${pose.small}w, ${full} ${pose.width}w` : undefined,
    sizes: pose.small ? sizes[pose.fit] : undefined,
    width: pose.width,
    height: pose.height,
  };
}
