export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export function buttonClass(variant: ButtonVariant, size: 'sm' | 'md' = 'md', extra = '') {
  const base =
    'group inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505] disabled:pointer-events-none disabled:opacity-40';
  const sizes = size === 'sm' ? 'h-9 px-4 text-[13px]' : 'h-11 px-6 text-sm';
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-white text-black hover:bg-white/85',
    secondary: 'border border-white/20 text-white hover:border-white/60 hover:bg-white/[0.04]',
    ghost: 'text-white/60 hover:text-white',
  };
  return `${base} ${sizes} ${variants[variant]} ${extra}`;
}
