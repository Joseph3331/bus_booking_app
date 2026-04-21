import { useRef } from "react";
import "./SpotlightCard.css";

function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(122, 211, 255, 0.16)",
}) {
  const containerRef = useRef(null);

  const handleMouseMove = (event) => {
    if (!containerRef.current) {
      return;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    containerRef.current.style.setProperty("--mouse-x", `${x}px`);
    containerRef.current.style.setProperty("--mouse-y", `${y}px`);
    containerRef.current.style.setProperty("--spotlight-color", spotlightColor);
  };

  return (
    <div
      ref={containerRef}
      className={`card-spotlight ${className}`.trim()}
      onMouseMove={handleMouseMove}
    >
      {children}
    </div>
  );
}

export default SpotlightCard;
