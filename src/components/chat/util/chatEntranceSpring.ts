import { spring } from '@app/styles/motion';

interface SpringTunableAnimation {
  damping(value: number): this;
  stiffness(value: number): this;
  mass(value: number): this;
}

export function chatEntranceSpring<
  T extends SpringTunableAnimation,
>(animation: { springify(): T }): T {
  const { damping, mass, stiffness } = spring.gentle;

  return animation.springify().damping(damping).stiffness(stiffness).mass(mass);
}
