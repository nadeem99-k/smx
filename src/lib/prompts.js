export const ALLOWED_MODES = ['bikini', 'enhance', 'outfit', 'emoji_remove'];

export const MODE_LABELS = {
  bikini: 'Bikini Mode',
  enhance: 'NUDE Mode',
  outfit: 'Edit Outfits',
  emoji_remove: 'Mask / Emoji Remove',
};

const PRESERVATION_BASE =
  "Keep the person's exact face, facial features, expression, hair, skin tone, natural body proportions, pose, camera angle, lighting, color tone, and entire background completely unchanged.";

/**
 * Builds the final generation prompt for the allowed editing modes.
 * Supports 'bikini', 'enhance', 'outfit', and 'emoji_remove'.
 */
export function buildGenerationPrompt(userPrompt = '', mode = 'enhance') {
  const cleanPrompt = typeof userPrompt === 'string' ? userPrompt.trim().slice(0, 400) : '';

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

  if (mode === 'outfit') {
    const outfitTarget = cleanPrompt || 'a stylish, well-fitted modern outfit';
    return (
      `Photorealistic virtual try-on edit: completely replace every visible piece of the person's current clothing ` +
      `(old neckline, sleeves, straps, waistband, hem, and outer layers) with ${outfitTarget}. ` +
      `Ensure no traces of the original outfit remain anywhere along the collar, shoulders, waist, or edges. ` +
      `Fit the new garment naturally to the person's exact body shape, posture, and shoulder width without altering their silhouette. ` +
      `Render crisp opaque fabric weave, clean stitching, natural gravity folds, subtle embroidery/seam depth, and believable contact shadows where fabric meets skin. ` +
      `Apply realistic ambient light wrap matching the original scene so the clothing looks genuinely photographed in the same light. ` +
      `${PRESERVATION_BASE} Keep hands, fingers, neck, and hair strands resting naturally over the new clothing. ` +
      `Match the exact camera lens depth of field, grain, white balance, and color tone of the original photo. ` +
      `Avoid floating fabric edges, warped patterns, distorted borders, or mismatched colors.`
    );
  }

  if (mode === 'emoji_remove') {
    const target =
      cleanPrompt ||
      'all emojis, stickers, face masks, text overlays, doodles, and artificial coverings';
    return (
      `Edit the photo to cleanly and completely remove ${target}. ` +
      `Seamlessly inpaint and reconstruct the hidden areas behind them with completely natural, photorealistic details ` +
      `(matching skin tone, natural lighting, shadows, clothing folds, hair strands, or background texture). ` +
      `Keep every other unmasked part of the person's identity, pose, outfit, lighting, and background completely unchanged. ` +
      `Do not leave any blur, smudge, artifact, or leftover outline where the mask or emoji was removed.`
    );
  }

  // Default / 'enhance' mode: HD Enhancer & Remaster
  const customDetail = cleanPrompt ? ` Additional enhancement detail: ${cleanPrompt}.` : '';
  return (
    `Edit the photo to remove all outer clothes, swimwear, and undergarments from the person so their body is completely unclothed with realistic bare skin and accurate, natural human anatomy matching their original build and proportions.${customDetail} ` +
    ` Blend natural lighting, soft shadows, and realistic skin texture seamlessly with the original photograph.`
  );
}
