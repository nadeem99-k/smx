export const QUALITY_MODELS = [
  { id: 'agnes-image-2.5-flash', label: 'Best Quality', badge: '👑' },
  { id: 'agnes-image-2.1-flash', label: 'Balanced', badge: '⚡' },
  { id: 'agnes-image-2.0-flash', label: 'Fast', badge: '🚀' },
];

export const OUTFIT_CATEGORIES = [
  { id: 'all', label: 'All Outfits', sticker: '✨' },
  { id: 'desi', label: 'Desi / Traditional', sticker: '🪷' },
  { id: 'western', label: 'Western / Casual', sticker: '👖' },
  { id: 'party', label: 'Party & Formal', sticker: '💎' },
];

export const OUTFIT_OPTIONS = [
  {
    id: 'short-lehnga',
    name: 'Short lehnga',
    category: 'desi',
    sticker: '💃',
    accent: 'from-rose-500/15 to-amber-400/20 border-rose-200/80',
    desc: 'Stylish short choli with flared embroidered lehnga skirt',
    prompt:
      'a high-fashion South Asian short lehnga outfit featuring a tailored, short fitted embroidered choli blouse (fine zari, threadwork, and delicate beaded edging along the neckline and hem), paired with a flared high-waisted pleated georgette/silk lehnga skirt showing ornate border detailing, and a lightweight sheer organza dupatta with scalloped embroidered edges draped naturally over the shoulders and arms',
  },
  {
    id: 'shalwar-kameez',
    name: 'Shalwar kameez',
    category: 'desi',
    sticker: '🪷',
    accent: 'from-emerald-500/15 to-teal-400/20 border-emerald-200/80',
    desc: 'Classic Pakistani/Indian embroidered shalwar kameez',
    prompt:
      'a graceful, boutique-tailored Pakistani shalwar kameez crafted from crisp soft fabric (cotton-silk or lawn) featuring intricate thread and tilla embroidery along the neckline, cuffs, and shirt hem, neatly fitted straight kameez, comfortably pleated matching shalwar trousers with crisp fall, and a softly draped lightweight chiffon dupatta with delicate lace trimming resting naturally across the shoulder',
  },
  {
    id: 'jeans-top',
    name: 'Jeans top',
    category: 'western',
    sticker: '👖',
    accent: 'from-sky-500/15 to-indigo-400/20 border-sky-200/80',
    desc: 'Modern fitted denim jeans with a stylish casual top',
    prompt:
      'a stylish modern casual outfit with authentic high-waisted blue denim jeans (realistic twill weave, crisp topstitching, belt loops, button fly, subtle natural fading at knees/thighs) paired with a chic, well-fitted contemporary top tucked cleanly at the waist with natural fabric creases and soft daylight texture',
  },
  {
    id: 'tank-top',
    name: 'Tank top',
    category: 'western',
    sticker: '👚',
    accent: 'from-fuchsia-500/15 to-pink-400/20 border-fuchsia-200/80',
    desc: 'Clean fitted sleeveless tank top paired with casual bottoms',
    prompt:
      'a clean, minimalist, well-fitted sleeveless ribbed cotton tank top with neat wide straps, crisp opaque fabric texture, realistic collar and armhole binding, and subtle natural stretch folds around the torso, paired seamlessly with stylish high-waisted casual jeans or tailored trousers',
  },
  {
    id: 'short-shirt',
    name: 'Short shirt',
    category: 'western',
    sticker: '👕',
    accent: 'from-violet-500/15 to-sky-400/20 border-violet-200/80',
    desc: 'Trendy short button-down or cropped casual shirt',
    prompt:
      'a trendy, sharply tailored short-length button-down shirt (crisp breathable cotton-poplin or soft linen blend, clean structured collar, neat button placket, slightly cropped straight hem sitting right at the waist, subtle natural fabric wrinkles at the sleeves and elbows) paired effortlessly with fitted high-waisted trousers or denim jeans',
  },
  {
    id: 'saree',
    name: 'Saaree',
    category: 'desi',
    sticker: '🥻',
    accent: 'from-rose-500/15 to-fuchsia-400/20 border-rose-200/80',
    desc: 'Elegant draped traditional saree with matching blouse',
    prompt:
      'an exquisite, realistically draped traditional silk or soft georgette saree featuring crisp waist pleats, delicate woven zari border running seamlessly along the drape, and a graceful pallu falling naturally across the left shoulder, paired with a well-fitted, neatly tailored matching saree blouse with clean neckline stitching and opaque luxury fabric sheen',
  },
  {
    id: 'kurti-palazzo',
    name: 'Kurti & Palazzo',
    category: 'desi',
    sticker: '🌸',
    accent: 'from-pink-500/15 to-rose-400/20 border-pink-200/80',
    desc: 'Chic printed/embroidered kurti with wide palazzo pants',
    prompt:
      'a chic boutique-style mid-length kurti in soft breathable cotton-silk with neat embroidered neckline and 3/4 sleeves, paired with airy wide-leg palazzo trousers showing crisp pleats and natural movement folds',
  },
  {
    id: 'anarkali',
    name: 'Anarkali Suit',
    category: 'desi',
    sticker: '🌺',
    accent: 'from-amber-500/15 to-rose-400/20 border-amber-200/80',
    desc: 'Flowing floor-length flared Anarkali frock & dupatta',
    prompt:
      'a regal, floor-length flowing Anarkali suit in rich georgette or chiffon with a fitted embroidered bodice, finely pleated kali panels creating natural flared drape, delicate lace border at the hem, and a matching sheer dupatta with subtle zari edging',
  },
  {
    id: 'lawn-suit',
    name: 'Lawn Suit',
    category: 'desi',
    sticker: '🌿',
    accent: 'from-lime-500/15 to-emerald-400/20 border-lime-200/80',
    desc: 'Fresh summer printed lawn kameez, trousers & dupatta',
    prompt:
      'a crisp, authentic Pakistani designer summer printed lawn suit with a straight-cut breathable cotton kameez featuring subtle floral motifs and lace trim, clean ankle-length trousers, and a feather-light printed voile/chiffon dupatta draped gracefully',
  },
  {
    id: 'bridal-lehenga',
    name: 'Bridal Lehenga',
    category: 'party',
    sticker: '👑',
    accent: 'from-amber-500/20 to-red-400/20 border-amber-200/90',
    desc: 'Heavy ornate wedding lehenga with zari & stone work',
    prompt:
      'a couture South Asian bridal lehenga crafted in plush raw silk or velvet featuring ultra-detailed antique zari, dabka, sequin, and stone hand-embroidery, tailored heavily worked choli blouse, voluminous flared bridal skirt with rich borders, and a finely embroidered net dupatta draped gracefully across the shoulders',
  },
  {
    id: 'sharara',
    name: 'Sharara Suit',
    category: 'party',
    sticker: '💫',
    accent: 'from-purple-500/15 to-pink-400/20 border-purple-200/80',
    desc: 'Festive short kameez with flared sharara bottoms',
    prompt:
      'a festive designer sharara suit with a tailored short kameez richly accented with gota and thread embroidery, paired with wide dramatically flared gathered sharara trousers with metallic lace trim, and a sheer matching bordered dupatta',
  },
  {
    id: 'maxi-dress',
    name: 'Maxi Dress',
    category: 'party',
    sticker: '🌷',
    accent: 'from-rose-400/15 to-violet-400/20 border-rose-200/80',
    desc: 'Long flowing elegant summer or evening maxi dress',
    prompt:
      'a graceful, editorial-style floor-length maxi dress in soft flowing chiffon or silk-crepe with a neatly tailored waist, smooth layered folds catching natural light, and elegant modest coverage',
  },
  {
    id: 'crop-top-skirt',
    name: 'Crop Top & Skirt',
    category: 'western',
    sticker: '🎀',
    accent: 'from-pink-500/15 to-purple-400/20 border-pink-200/80',
    desc: 'Trendy fitted crop top paired with a flowing skirt',
    prompt:
      'a fashionable contemporary two-piece outfit with a cleanly tailored opaque fitted crop top paired with a high-waisted flowing pleated or A-line skirt showing natural fabric swing and crisp waistband stitching',
  },
  {
    id: 'evening-gown',
    name: 'Evening Gown',
    category: 'party',
    sticker: '🥂',
    accent: 'from-indigo-500/15 to-fuchsia-400/20 border-indigo-200/80',
    desc: 'Glamorous formal gown for receptions & dinners',
    prompt:
      'a glamorous red-carpet formal evening gown crafted from luxurious matte satin or silk-chiffon with structured tailoring at the bodice, graceful draped folds flowing downward, subtle sheen highlights, and refined finish',
  },
  {
    id: 'mini-dress',
    name: 'Short Dress',
    category: 'party',
    sticker: '👗',
    accent: 'from-fuchsia-500/15 to-rose-400/20 border-fuchsia-200/80',
    desc: 'Chic modern short party dress with clean tailoring',
    prompt:
      'a chic modern short party dress crafted in high-quality opaque crepe or textured satin with clean seams, crisp tailored fit at the waist and shoulders, subtle natural drape, and contemporary boutique finish',
  },
  {
    id: 'denim-jacket',
    name: 'Denim Jacket',
    category: 'western',
    sticker: '🧥',
    accent: 'from-blue-500/15 to-cyan-400/20 border-blue-200/80',
    desc: 'Layered blue denim jacket over fitted tee & jeans',
    prompt:
      'a classic structured medium-wash blue denim jacket (realistic heavy cotton twill, metal shank buttons, chest flap pockets, contrast amber topstitching) worn open over a clean fitted plain cotton tee and matching slim denim jeans',
  },
  {
    id: 'hoodie-joggers',
    name: 'Hoodie & Joggers',
    category: 'western',
    sticker: '🧸',
    accent: 'from-amber-400/15 to-orange-300/20 border-amber-200/80',
    desc: 'Cozy streetwear pullover hoodie & tapered joggers',
    prompt:
      'a cozy premium streetwear fleece pullover hoodie (soft brushed cotton texture, ribbed cuffs and hem, natural fabric hood drape, clean drawstrings) paired with matching tapered cotton joggers',
  },
  {
    id: 'formal-blazer',
    name: 'Formal Blazer',
    category: 'party',
    sticker: '💼',
    accent: 'from-slate-500/15 to-indigo-400/20 border-slate-200/90',
    desc: 'Sharp tailored blazer, inner top & fitted trousers',
    prompt:
      'a sharp, impeccably tailored structured formal blazer with crisp notched lapels, clean shoulder line, and realistic suiting wool-blend texture, layered over a smooth fitted inner blouse and matching slim tailored trousers',
  },
  {
    id: 'coord-set',
    name: 'Co-ord Set',
    category: 'western',
    sticker: '💎',
    accent: 'from-cyan-500/15 to-violet-400/20 border-cyan-200/80',
    desc: 'Matching two-piece modern top and trousers set',
    prompt:
      'a trendy minimalist matching two-piece co-ord set in refined linen-blend or textured crepe, featuring a sharply tailored relaxed top and crisp high-waisted wide-leg trousers in identical color and fabric weave',
  },
  {
    id: 'off-shoulder-top',
    name: 'Off-Shoulder Top',
    category: 'western',
    sticker: '🦋',
    accent: 'from-sky-400/15 to-fuchsia-400/20 border-sky-200/80',
    desc: 'Stylish off-shoulder blouse paired with jeans/skirt',
    prompt:
      'a stylish, well-fitted off-shoulder blouse in soft opaque cotton-poplin or ribbed knit featuring a neat elasticized neckline resting naturally across the shoulders and soft sleeve folds, paired with fitted high-waisted blue jeans',
  },
  {
    id: 'party-frock',
    name: 'Party Frock',
    category: 'party',
    sticker: '🎉',
    accent: 'from-violet-500/15 to-amber-400/20 border-violet-200/80',
    desc: 'Pretty flared festive frock with delicate lace/embroidery',
    prompt:
      'a pretty festive flared party frock crafted from layered net, organza, or georgette with delicate floral lace and subtle shimmer embroidery along the fitted bodice, crisp waistband, and softly voluminous pleated skirt',
  },
  {
    id: 'abaya',
    name: 'Modest Abaya',
    category: 'desi',
    sticker: '🌙',
    accent: 'from-indigo-500/15 to-slate-400/20 border-indigo-200/80',
    desc: 'Graceful flowing abaya with matching headscarf',
    prompt:
      'a graceful, luxury modest flowing abaya crafted from smooth matte Nida/crepe fabric with refined minimal cuff detailing, clean long draping folds, and a matching lightweight chiffon hijab scarf neatly draped',
  },
  {
    id: 'activewear',
    name: 'Gym / Activewear',
    category: 'western',
    sticker: '⚡',
    accent: 'from-teal-500/15 to-cyan-400/20 border-teal-200/80',
    desc: 'Fitted athletic top and matching high-waisted leggings',
    prompt:
      'a sleek, modern athletic activewear set in crisp matte stretch-knit fabric with clean flatlock seams, featuring a fitted opaque sporty top paired with matching high-waisted compression leggings',
  },
  {
    id: 'dupatta-kameez',
    name: 'Dupatta & Kameez',
    category: 'desi',
    sticker: '🌼',
    accent: 'from-yellow-400/20 to-emerald-400/15 border-yellow-200/80',
    desc: 'Simple elegant straight kameez with flowing dupatta',
    prompt:
      'a classic, elegantly tailored straight-cut embroidered kameez in soft breathable cotton-silk with delicate border work along the sleeves and daman, crisp slim cigarette trousers, and a gracefully draped sheer chiffon dupatta',
  },
];

export const EMOJI_REMOVE_PRESETS = [
  {
    id: 'all-stickers',
    label: 'All Emojis & Stickers',
    sticker: '✨',
    accent: 'from-violet-500/15 to-fuchsia-400/20 border-violet-200/80',
    desc: 'Remove every sticker, emoji & doodle',
    instruction:
      'all emojis, stickers, doodles, drawings, and graphic overlays placed over the person or photo',
  },
  {
    id: 'face-emoji',
    label: 'Face Emoji / Smiley',
    sticker: '😊',
    accent: 'from-amber-400/20 to-rose-400/15 border-amber-200/80',
    desc: 'Clear heart, smiley & face stickers',
    instruction:
      'the emoji, smiley, or sticker covering the face, reconstructing realistic natural facial features, eyes, nose, lips, and skin tone',
  },
  {
    id: 'face-mask',
    label: 'Face / Surgical Mask',
    sticker: '😷',
    accent: 'from-sky-500/15 to-cyan-400/20 border-sky-200/80',
    desc: 'Restore lower face naturally',
    instruction:
      'the face mask or cloth covering the lower face, reconstructing natural lips, nose, chin, jawline, and matching skin texture',
  },
  {
    id: 'text-watermark',
    label: 'Text & Watermarks',
    sticker: '🔤',
    accent: 'from-emerald-500/15 to-teal-400/20 border-emerald-200/80',
    desc: 'Erase captions, names & watermarks',
    instruction:
      'all overlaid text, captions, usernames, dates, and watermarks cleanly while restoring the underlying image naturally',
  },
  {
    id: 'censor-blur',
    label: 'Blur / Censor Box',
    sticker: '⬛',
    accent: 'from-slate-500/15 to-purple-400/20 border-slate-200/90',
    desc: 'Fix mosaic, black bar & blur patches',
    instruction:
      'any censor bar, black box, mosaic, or blurred sticker patch covering parts of the photo, restoring natural continuous details',
  },
  {
    id: 'sunglasses',
    label: 'Sunglasses / Shades',
    sticker: '🕶️',
    accent: 'from-indigo-500/15 to-pink-400/20 border-indigo-200/80',
    desc: 'Reveal natural eyes & lighting',
    instruction:
      'the sunglasses or dark glasses on the face, reconstructing realistic natural eyes, eyebrows, and natural lighting',
  },
];
