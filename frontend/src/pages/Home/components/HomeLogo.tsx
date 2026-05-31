interface HomeLogoProps {
  title: string;
}

export function HomeLogo({ title }: HomeLogoProps) {
  return (
    <h1 className="font-display bg-gradient-to-b from-casino-gold to-casino-goldMuted bg-clip-text text-center text-5xl font-bold tracking-wide text-transparent md:text-6xl">
      {title}
    </h1>
  );
}
