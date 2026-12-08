import type { CSSProperties } from "react";
import { useInView } from "../../hooks/useInView";
import { SIGNATURE_GLYPHS, SIGNATURE_HEIGHT, SIGNATURE_WIDTH } from "./signaturePaths";

/**
 * Full handwritten "CampusFix" signature. Each glyph is drawn as a pen stroke
 * in sequence when the section scrolls into view, then the ink settles and a
 * restrained warm glow builds and fades to a soft resting level. Nothing
 * slides or loops horizontally. Reduced-motion users see the finished mark.
 */
export function Signature() {
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.45, rootMargin: "0px" });
  const underlineY = SIGNATURE_HEIGHT + 6;
  const viewBox = `0 0 ${SIGNATURE_WIDTH} ${SIGNATURE_HEIGHT + 40}`;

  return (
    <div ref={ref} className={`cfx-signature${inView ? " is-drawn" : ""}`}>
      <svg className="cfx-signature__svg" viewBox={viewBox} role="img" aria-labelledby="cfx-signature-title">
        <title id="cfx-signature-title">CampusFix — handwritten signature</title>
        <g className="cfx-signature__ink">
          {SIGNATURE_GLYPHS.map((d, i) => (
            <path key={i} d={d} pathLength={1} style={{ "--i": i } as CSSProperties} />
          ))}
        </g>
        <path
          className="cfx-signature__underline"
          pathLength={1}
          d={`M ${SIGNATURE_WIDTH * 0.1} ${underlineY + 10} C ${SIGNATURE_WIDTH * 0.32} ${underlineY - 4}, ${SIGNATURE_WIDTH * 0.62} ${underlineY - 6}, ${SIGNATURE_WIDTH * 0.78} ${underlineY + 2} S ${SIGNATURE_WIDTH * 0.93} ${underlineY + 8}, ${SIGNATURE_WIDTH * 0.97} ${underlineY - 8}`}
        />
      </svg>
    </div>
  );
}
