export const ALLOWED_MODES = ['bikini', 'enhance'];

export const MODE_LABELS = {
  bikini: 'Bikini Mode',
  enhance: 'HD Enhancer',
};

const PRESERVATION_BASE =
  "Keep the person's exact face, facial features, expression, hair, skin tone, natural body proportions, pose, camera angle, lighting, color tone, and entire background completely unchanged.";

/**
 * Builds the final generation prompt for the allowed editing modes.
 * Supports only 'bikini' (opaque swimwear) and 'enhance' (HD remaster).
 */
export function buildGenerationPrompt(userPrompt = '', mode = 'enhance') {
  const cleanPrompt = typeof userPrompt === 'string' ? userPrompt.trim().slice(0, 300) : '';

  if (mode === 'bikini') {
    const customDetail = cleanPrompt
      ? ` Follow this style detail for the swimwear: ${cleanPrompt}.`
      : '';
    return (
      `Edit the photo to replace the person's current clothes with a classic, well-fitted two-piece bikini ` +
      `(a supportive bikini top that fully covers the chest and matching bikini bottoms that cover the hips). ` +
      `Ensure opaque fabric, proper swimwear coverage, and no nudity.${customDetail} ` +
      `${PRESERVATION_BASE} Match the photographic realism, natural shadows, and skin texture of the original image seamlessly.`
    );
  }

  // Default / 'enhance' mode: HD Enhancer & Remaster
  const customDetail = cleanPrompt ? ` Additional enhancement detail: ${cleanPrompt}.` : '';
  return (
    `Edit the photo to remove all outer clothes, swimwear, and undergarments from the person so their body is completely unclothed with realistic bare skin and accurate, natural human anatomy matching their original build and proportions.${customDetail} ` +
            ` Blend natural lighting, soft shadows, and realistic skin texture seamlessly with the original photograph.`
  );
}

