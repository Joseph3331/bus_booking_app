import SpotlightCard from "../bits/SpotlightCard";

function Card({
  children,
  className = "",
  spotlightColor,
  interactive = true,
  tone = "default",
}) {
  return (
    <SpotlightCard
      className={`card card--${tone} ${interactive ? "card--interactive" : "card--static"} ${className}`.trim()}
      spotlightColor={
        spotlightColor || (interactive ? "rgba(122, 211, 255, 0.18)" : "rgba(0, 0, 0, 0)")
      }
    >
      {children}
    </SpotlightCard>
  );
}

export default Card;
