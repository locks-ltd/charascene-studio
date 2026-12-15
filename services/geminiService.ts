
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import JSZip from "jszip";

// Available models for image generation
export const MODELS = {
  PRO: 'gemini-3-pro-image-preview', // High quality, supports resolution upscale
  FLASH: 'gemini-3.1-flash-image-preview'    // Faster, standard resolution
} as const;

export type ModelType = typeof MODELS[keyof typeof MODELS];

export type LocationPreset =
  | 'big_sight'
  | 'urban'
  | 'living'
  | 'bedroom'
  | 'study'
  | 'outdoor_pool'
  | 'indoor_pool'
  | 'beach'
  | 'studio'
  | 'white_bg'
  | 'custom'
  | 'custom_image'; // Added for background upload

export type CameraAngle = 'none' | 'front' | 'above' | 'below' | 'side' | 'back' | 'three_view';

export type BackgroundStyle = 'realistic' | 'illustration';

export type FootwearSetting =
  | 'default'
  | 'barefoot'
  | 'sandals'
  | 'barefoot_shoes'
  | 'socks'
  | 'socks_shoes'
  | 'tights'
  | 'tights_shoes';

export type PoseSetting = 'disabled' | 'standing' | 'sitting' | 'lying' | 'a_pose' | 'custom' | 'image';
export type CostumeSetting = 'disabled' | 'casual' | 'uniform' | 'custom' | 'image';

// Added missing CharacterSheetData interface
export interface CharacterSheetData {
  name: string;
  age: string;
  height: string;
  personality: string;
  bio: string;
  designNotes: string;
}

const LOCATION_PROMPTS: Record<string, string> = {
  big_sight: "Tokyo Big Sight (distinctive inverted pyramid architecture in background)",
  urban: "Busy modern city street, blurred pedestrians in background, Tokyo urban vibe",
  living: "Modern stylish living room, cozy atmosphere, natural light, high-end furniture",
  bedroom: "Cozy bedroom, soft lighting, comfortable atmosphere, bed in background",
  study: "Home office or study room, bookshelves, desk, intellectual atmosphere",
  outdoor_pool: "Luxury outdoor swimming pool, bright sunlight, resort atmosphere, sparkling water",
  indoor_pool: "Indoor swimming pool, tiled surfaces, artificial lighting, clear water",
  beach: "Sunny beach, ocean background, sandy shore, blue sky, summer vibe",
  studio: "Professional indoor cosplay studio, simple white or neutral background, studio lighting",
  white_bg: "Solid white background (#FFFFFF). Pure white, no shadows, no floor texture. Object isolation for transparency/cutout.",
  custom_image: "The location depicted in the provided background image (Image 2)"
};

export const constructPrompt = (
  locationPreset: LocationPreset,
  customLocationText: string,
  useModelStyle: boolean,
  extremeLegs: boolean,
  is25D: boolean,
  hasBackgroundImage: boolean,
  isFingerFix: boolean,
  isScaleCorrected: boolean,
  isMultipleMode: boolean,
  cameraAngle: CameraAngle,
  backgroundStyle: BackgroundStyle,
  footwearSetting: FootwearSetting,
  poseSetting: PoseSetting,
  customPoseText: string,
  hasPoseImage: boolean,
  costumeSetting: CostumeSetting,
  customCostumeText: string,
  hasCostumeImage: boolean,
  isRawMode: boolean
): string => {

  // Logic to determine if Three View Drawing is requested via Camera Angle
  const isThreeView = cameraAngle === 'three_view';

  // 1. Determine Location Description
  let locationDescription = LOCATION_PROMPTS[locationPreset];

  if (locationPreset === 'custom' && customLocationText.trim()) {
    locationDescription = customLocationText;
  } else if (locationPreset === 'custom' && !customLocationText.trim()) {
    locationDescription = LOCATION_PROMPTS['big_sight'];
  } else if (locationPreset === 'custom_image') {
    if (hasBackgroundImage) {
       locationDescription = "The exact environment shown in the SECOND input image (Background Reference).";
    } else {
       locationDescription = LOCATION_PROMPTS['big_sight']; // Fallback if image missing
    }
  }

  // 2. Camera Instructions
  let cameraInstruction = "Auto/Natural";
  switch(cameraAngle) {
    case 'above': cameraInstruction = "High angle shot (Looking down)"; break;
    case 'below': cameraInstruction = "Low angle shot (Looking up)"; break;
    case 'side': cameraInstruction = "Side profile view"; break;
    case 'back': cameraInstruction = "View from behind (Back view)"; break;
    case 'front': cameraInstruction = "Front facing (Eye level)"; break;
    case 'three_view': cameraInstruction = "THREE-VIEW CHARACTER SHEET: Front View, Side View, and Back View aligned horizontally."; break;
    case 'none': default: cameraInstruction = "Unspecified (Auto-compose based on subject)"; break;
  }

  // 3. Footwear Instructions
  let footwearInstruction = "";
  switch(footwearSetting) {
    case 'barefoot': footwearInstruction = "Subject is BAREFOOT. NO shoes. Bare feet fully visible."; break;
    case 'sandals': footwearInstruction = "Subject is wearing SANDALS on bare feet."; break;
    case 'barefoot_shoes': footwearInstruction = "Subject is wearing shoes on BARE FEET (No socks visible, bare ankles)."; break;
    case 'socks': footwearInstruction = "Subject is wearing SOCKS ONLY. NO shoes (Shoeless)."; break;
    case 'socks_shoes': footwearInstruction = "Subject is wearing shoes with VISIBLE SOCKS."; break;
    case 'tights': footwearInstruction = "Subject is wearing TIGHTS/PANTYHOSE ONLY. NO shoes."; break;
    case 'tights_shoes': footwearInstruction = "Subject is wearing TIGHTS/PANTYHOSE with shoes."; break;
    case 'default': default: footwearInstruction = "Match source image footwear exactly."; break;
  }

  // 4. Pose Instructions
  let poseInstruction = "Match source image pose.";
  if (poseSetting === 'standing') poseInstruction = "Standing pose.";
  else if (poseSetting === 'sitting') poseInstruction = "Sitting pose.";
  else if (poseSetting === 'lying') poseInstruction = "Lying down / Reclining pose.";
  else if (poseSetting === 'a_pose') poseInstruction = "A-Pose (Arms extended downward at 45 degree angle, legs straight).";
  else if (poseSetting === 'custom') poseInstruction = customPoseText;
  else if (poseSetting === 'image' && hasPoseImage) poseInstruction = "MIMIC THE POSE shown in the POSE REFERENCE IMAGE input exactly.";

  // 5. Costume Instructions
  let costumeInstruction = "Match source image costume.";
  if (costumeSetting === 'casual') costumeInstruction = "Casual daily wear (Modern street fashion).";
  else if (costumeSetting === 'uniform') costumeInstruction = "School Uniform (Seifuku/Blazer).";
  else if (costumeSetting === 'custom') costumeInstruction = customCostumeText;
  else if (costumeSetting === 'image' && hasCostumeImage) costumeInstruction = "WEAR THE OUTFIT shown in the COSTUME REFERENCE IMAGE input exactly.";

  // 6. Input Handling Description
  let inputHandlingDesc = "Input 1: Character Source.";
  let inputIndex = 2;
  if (hasBackgroundImage) {
    inputHandlingDesc += ` Input ${inputIndex}: Background Reference.`;
    inputIndex++;
  }
  if (hasPoseImage && poseSetting === 'image') {
    inputHandlingDesc += ` Input ${inputIndex}: Pose Reference.`;
    inputIndex++;
  }
  if (hasCostumeImage && costumeSetting === 'image') {
    inputHandlingDesc += ` Input ${inputIndex}: Costume Reference.`;
    inputIndex++;
  }
  inputHandlingDesc += " Action: Composite Character 1 into Environment.";

  // Determine Background Style String
  let bgStyleDesc = "Photorealistic, 8k, cinematic lighting, depth of field";

  if (locationPreset === 'white_bg') {
     bgStyleDesc = "Studio lighting, flat pure white background, high contrast isolation, no bokeh";
  }

  if (backgroundStyle === 'illustration') {
    bgStyleDesc = "High-quality Anime Illustration, Makoto Shinkai style, vibrant colors, 2D art";
    if (locationPreset === 'white_bg') {
        bgStyleDesc = "Anime style character on solid white background, no background art, clean cutout";
    }
  }

  // --- Dynamic Shape/Style Instructions based on Model Mode ---

  // If Model Style is ON: We allow body modification to fit the model look.
  // If Model Style is OFF: We STRICTLY preserve the original shape (as per user request).
  const shapePreservationInstruction = useModelStyle
    ? "Adapt the character's physique to a high-fashion model standard (Tall, Slender, elegant proportions). Minor silhouette changes allowed to achieve this look."
    : "CRITICAL: The character's body shape, silhouette, and costume outline must be IDENTICAL to the source image. Do not change the physique.";

  const stylePreservationInstruction = is25D
    ? "Keep original 2D anime shading, outlines, and facial features. Apply global illumination only."
    : (useModelStyle
        ? "Convert to Real Life: Realistic skin texture, realistic lighting. Apply fashion photography aesthetics."
        : "Convert to Real Life: Realistic skin texture, realistic lighting. KEEP ANATOMY/SHAPE 100% ORIGINAL.");

  // 7. Construct JSON Object
  const promptObject: any = {
    _instructions: "Generate an image strictly following this JSON specification.",
    task: {
      type: is25D
        ? (isThreeView ? "Character Design Sheet (Three-View)" : "2.5D Composition")
        : "Anime-to-Real Transformation",
      objective: is25D
        ? "Composite the source anime character into a new environment while PRESERVING their 2D art style."
        : "Transform the source anime character into a photorealistic human."
    },
    input_handling: inputHandlingDesc,

    environment: {
      location: locationDescription,
      background_style: bgStyleDesc
    },

    camera_settings: {
      angle: cameraInstruction
    },

    subject_settings: {
      count_integrity: isMultipleMode
        ? "STRICT: Detect and generate the EXACT number of subjects found in the source image."
        : (isThreeView ? "THREE VIEWS: Front, Side, and Back views of the same character." : "Single subject (unless source implies otherwise)."),

      // Enforce preservation dynamically based on mode
      shape_preservation: shapePreservationInstruction,

      style_preservation: stylePreservationInstruction,

      costume_fidelity: "STRICT: 100% Match to source image design. Keep all details identical.",
      footwear_override: footwearInstruction,
      pose_override: poseInstruction,
      costume_override: costumeInstruction
    },

    corrections_and_constraints: {}
  };

  // 8. Add Conditional Logic to JSON

  // 2.5D Specifics
  if (is25D && isFingerFix) {
    promptObject.corrections_and_constraints.hand_anatomy = "CRITICAL FIX: Ensure exactly 5 fingers per hand. Correct joint positions while keeping 2D style.";
  }

  // Scale Correction
  if (isScaleCorrected) {
    promptObject.corrections_and_constraints.perspective_scale = "CRITICAL: Scale subject down to match the background's true depth and perspective. Do not render subject as a giant.";
  }

  // Raw Mode Logic (Added before Model Style to ensure texture overrides)
  if (isRawMode && !is25D) {
      promptObject.environment.lighting_mood = "Natural, ambient, slightly imperfect lighting. NOT studio lighting.";
      promptObject.subject_settings.texture_quality = "RAW PHOTO FINISH. Visible skin pores, slight skin imperfections, natural skin texture, fuzz. NO plastic smoothing. Film grain.";
      promptObject.task.style_modifier = "Amateur photography, candid shot, unedited raw file style, 35mm film aesthetic, slight noise.";

      // Override background style if it was just generic realistic
      if (backgroundStyle === 'realistic' && locationPreset !== 'white_bg') {
          promptObject.environment.background_style = "Real life snapshot, standard lens, natural bokeh.";
      }
  }

  // Model Style (Available in both modes now per request)
  if (useModelStyle) {
    // Facial/Age/Ethnicity specifications removed per user request.
    // Keeping a generic body style instruction to ensure the toggle affects the physique.
    promptObject.subject_settings.body_style = "Fashion model physique";

    if (extremeLegs) {
       promptObject.subject_settings.anatomy_override = {
         leg_length: "HYPER-SURREAL / IMPOSSIBLE PROPORTIONS",
         ratio: "Legs must be 80% of total body height",
         style: "CLAMP-style manga proportions translated to real textures",
         directive: "Ignore human skeletal limits. Stretch thighs and shins significantly."
       };
    }
  }

  // Return formatted JSON string
  return JSON.stringify(promptObject, null, 2);
};

// Helper for waiting
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to load image
const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

export const generateRealLifeImage = async (
  base64Image: string,
  mimeType: string,
  resolution: "1K" | "2K" | "4K",
  aspectRatio: string,
  prompt: string,
  model: ModelType,
  apiKey: string,
  backgroundImage?: string | null,
  backgroundMimeType?: string | null,
  poseImage?: string | null,
  poseMimeType?: string | null,
  costumeImage?: string | null,
  costumeMimeType?: string | null
): Promise<string> => {
  let retryCount = 0;
  const maxRetries = 2; // Reduced to 2 to prevent long hangs

  while (true) {
    try {
      const ai = new GoogleGenAI({ apiKey });

      // Configure image options
      const imageConfig: any = {
        aspectRatio: aspectRatio,
      };

      if (model === MODELS.PRO || model === MODELS.FLASH) {
        imageConfig.imageSize = resolution;
      }

      // Build parts array
      const parts: any[] = [
        // Prefixing with a clear instruction that the following text is a JSON prompt
        { text: "Follow these JSON specifications for image generation:\n" + prompt },
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
      ];

      // Add background image if provided
      if (backgroundImage && backgroundMimeType) {
        parts.push({
          inlineData: {
            data: backgroundImage,
            mimeType: backgroundMimeType,
          },
        });
      }

      // Add pose reference image if provided
      if (poseImage && poseMimeType) {
        parts.push({
          inlineData: {
            data: poseImage,
            mimeType: poseMimeType,
          },
        });
      }

      // Add costume reference image if provided
      if (costumeImage && costumeMimeType) {
        parts.push({
          inlineData: {
            data: costumeImage,
            mimeType: costumeMimeType,
          },
        });
      }

      const response = await ai.models.generateContent({
        model: model,
        contents: {
          parts: parts,
        },
        config: {
          imageConfig: imageConfig,
          // Relax safety settings significantly for Pro model to avoid false positives on cosplay/anime inputs
          safetySettings: [
            {
              category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
              threshold: HarmBlockThreshold.BLOCK_NONE,
            },
            {
              category: HarmCategory.HARM_CATEGORY_HARASSMENT,
              threshold: HarmBlockThreshold.BLOCK_NONE,
            },
            {
              category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
              threshold: HarmBlockThreshold.BLOCK_NONE,
            },
            {
              category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
              threshold: HarmBlockThreshold.BLOCK_NONE,
            },
          ]
        },
      });

      const candidate = response.candidates?.[0];

      if (candidate) {
        if (candidate.content?.parts) {
          let textContent = '';
          for (const part of candidate.content.parts) {
            if (part.inlineData && part.inlineData.data) {
              return `data:image/png;base64,${part.inlineData.data}`;
            }
            if (part.text) {
              textContent += part.text;
            }
          }
          if (textContent) {
            throw new Error(`Model returned text instead of image: ${textContent}`);
          }
        }

        if (candidate.finishReason) {
            const reason = candidate.finishReason as unknown as string;
            if (reason === 'SAFETY' || reason === 'IMAGE_SAFETY') {
              throw new Error("Generation blocked by safety filters. The AI detected potential safety issues in the prompt or source image.");
            }
            if (reason === 'OTHER' || reason === 'IMAGE_OTHER') {
              throw new Error("Generation failed due to general model refusal.");
            }
            throw new Error(`Model stopped generation. Reason: ${reason}`);
        }
      }

      throw new Error("No candidates returned. This usually happens if the model safety filter blocks the input image.");

    } catch (error: any) {
      const msg = error.message || '';
      // Catch 503 Overloaded, "Proxying failed", "Load failed", and generic Network TypeErrors
      const isRetryable =
        msg.includes('503') ||
        msg.includes('overloaded') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('Proxying failed') ||
        msg.includes('Load failed') ||
        error.name === 'TypeError' ||
        error.status === 503 ||
        error.code === 503 ||
        error.status === 500;

      if (isRetryable && retryCount < maxRetries) {
        retryCount++;
        // Slower Exponential backoff with jitter: 2s, 4s, 8s, 16s, 32s + random 0-1s
        const baseDelay = Math.pow(2, retryCount) * 1000;
        const delay = baseDelay + Math.random() * 1000;

        console.warn(`Model error (${error.status || error.name || 'Unknown'}). Retrying in ${Math.round(delay)}ms... (Attempt ${retryCount}/${maxRetries}) - ${msg}`);
        await wait(delay);
        continue;
      }

      console.error("Gemini Generation Error:", error);
      throw new Error(error.message || "Failed to generate image.");
    }
  }
};

export const editRealLifeImage = async (
  originalImage: string,
  originalMimeType: string,
  maskImage: string,
  maskMimeType: string,
  userPrompt: string,
  apiKey: string,
  model: ModelType = MODELS.FLASH
): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey });

        // Construct prompt for in-painting/editing
        const prompt = `
          You are an expert image editor.
          Input 1 is the source image.
          Input 2 is a mask image where white pixels indicate the area to edit.

          TASK: Edit the source image based on the mask and the following instruction: "${userPrompt}"

          CONSTRAINTS:
          1. Apply changes ONLY to the masked area (white pixels in Input 2).
          2. The unmasked area (black pixels in Input 2) must remain IDENTICAL to the source.
          3. Blend the changes seamlessly with the surrounding pixels.
          4. Maintain photorealism and lighting consistency.
        `;

        const response = await ai.models.generateContent({
            model: model,
            contents: {
                parts: [
                    { text: prompt },
                    {
                        inlineData: {
                            data: originalImage,
                            mimeType: originalMimeType,
                        },
                    },
                    {
                        inlineData: {
                            data: maskImage,
                            mimeType: maskMimeType,
                        },
                    }
                ],
            },
            config: {
                safetySettings: [
                    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                ]
            }
        });

        const candidate = response.candidates?.[0];
        if (candidate?.content?.parts) {
            for (const part of candidate.content.parts) {
                if (part.inlineData?.data) {
                    return `data:image/png;base64,${part.inlineData.data}`;
                }
            }
        }

        throw new Error("No image generated from edit request.");

    } catch (error: any) {
        console.error("Edit generation error:", error);
        throw new Error(error.message || "Failed to edit image.");
    }
};

export const generateSubjectMask = async (
  originalImage: string,
  originalMimeType: string,
  apiKey: string
): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey });
        const model = MODELS.FLASH; // Use Flash for faster mask generation

        // Prompt for creating a mask
        const prompt = "Generate a high-contrast binary mask for the main subject(s) in this image. The subject should be pure WHITE, and the background should be pure BLACK. Output ONLY the mask image.";

        const response = await ai.models.generateContent({
            model: model,
            contents: {
                parts: [
                    { text: prompt },
                    {
                        inlineData: {
                            data: originalImage,
                            mimeType: originalMimeType,
                        },
                    },
                ],
            },
            config: {
                safetySettings: [
                    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
                    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
                ]
            }
        });

        const candidate = response.candidates?.[0];
        if (candidate?.content?.parts) {
            for (const part of candidate.content.parts) {
                if (part.inlineData?.data) {
                    return `data:image/png;base64,${part.inlineData.data}`;
                }
            }
        }

        throw new Error("Failed to generate mask.");

    } catch (error: any) {
        console.error("Mask generation error:", error);
        throw new Error(error.message || "Failed to generate mask.");
    }
};

export const describeImage = async (
  base64Image: string,
  mimeType: string,
  apiKey: string,
  lang: string
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-3-flash-preview';

    // ユーザーの言語指定に基づいてプロンプトを構築
    let langInstruction = "English";
    if (lang === 'ja') langInstruction = "Japanese";
    else if (lang === 'ko') langInstruction = "Korean";
    else if (lang === 'zh_CN') langInstruction = "Simplified Chinese";
    else if (lang === 'zh_TW') langInstruction = "Traditional Chinese";

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            text: `Analyze this image in detail. Describe the character's appearance, including hair color, hairstyle, eye color, outfit details, pose, and expression. Provide the description in ${langInstruction}.`,
          },
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
        ],
      },
    });

    if (response.text) {
        return response.text;
    }
    return "No description generated.";
  } catch (error: any) {
    console.warn("Failed to describe image:", error);
    return `Analysis failed: ${error.message}`;
  }
};

export const generateLayeredZip = async (
  generatedImageBase64: string,
  originalImageBase64: string,
  apiKey: string
): Promise<Blob> => {
  try {
    // Robust check for JSZip
    if (typeof JSZip === 'undefined') {
        throw new Error("JSZip library failed to load. Please refresh the page.");
    }

    const zip = new JSZip();
    const folder = zip.folder("CharaScene-Studio_Layers");

    // 1. Prepare Base Images
    const generatedImgParts = generatedImageBase64.split(',');
    const generatedRaw = generatedImgParts.length > 1 ? generatedImgParts[1] : generatedImgParts[0];
    const generatedMime = generatedImgParts.length > 1 ? generatedImgParts[0].match(/:(.*?);/)?.[1] || 'image/png' : 'image/png';

    // Add Composite Result (Layer 1)
    folder?.file("01_Composite.png", generatedRaw, { base64: true });

    // Add Original Anime Source (Layer 4 - Reference)
    const originalRaw = originalImageBase64.split(',')[1];
    folder?.file("04_Original_Anime.png", originalRaw, { base64: true });

    // 2. Generate Mask via AI (Safely)
    let maskRaw: string | null = null;
    let maskBase64: string | null = null;

    try {
        maskBase64 = await generateSubjectMask(generatedRaw, generatedMime, apiKey);
        maskRaw = maskBase64.split(',')[1];
        folder?.file("03_Mask_BW.png", maskRaw, { base64: true });
    } catch (maskError) {
        console.warn("Mask generation failed, skipping layers that depend on mask.", maskError);
        // Continue without mask dependent layers
    }

    // 3. Process Layers using Canvas (Only if mask exists)
    if (maskBase64) {
        try {
            const [genImg, maskImg] = await Promise.all([
              loadImage(generatedImageBase64),
              loadImage(maskBase64)
            ]);

            const width = genImg.width;
            const height = genImg.height;

            // A. Create Character Cutout (Transparent BG)
            const charCanvas = document.createElement('canvas');
            charCanvas.width = width;
            charCanvas.height = height;
            const charCtx = charCanvas.getContext('2d');
            if (charCtx) {
              charCtx.drawImage(genImg, 0, 0);
              // Keep only where mask is white
              charCtx.globalCompositeOperation = 'destination-in';
              charCtx.drawImage(maskImg, 0, 0);

              const charData = charCanvas.toDataURL('image/png').split(',')[1];
              folder?.file("02_Character_Layer.png", charData, { base64: true });
            }

            // B. Create Background Only (Rough estimate - Inverse Mask)
            const bgCanvas = document.createElement('canvas');
            bgCanvas.width = width;
            bgCanvas.height = height;
            const bgCtx = bgCanvas.getContext('2d');
            if (bgCtx) {
              bgCtx.drawImage(genImg, 0, 0);
              // Remove where mask is white
              bgCtx.globalCompositeOperation = 'destination-out';
              bgCtx.drawImage(maskImg, 0, 0);

              const bgData = bgCanvas.toDataURL('image/png').split(',')[1];
              folder?.file("05_Background_Layer_with_Hole.png", bgData, { base64: true });
            }
        } catch (canvasError) {
            console.error("Canvas layer processing failed:", canvasError);
        }
    }

    // 4. Generate Zip
    const content = await zip.generateAsync({ type: "blob" });
    return content;

  } catch (error: any) {
    console.error("Layer generation failed:", error);
    throw new Error("Failed to create layered zip file: " + error.message);
  }
};
