export const CVD_TYPES = [
  {
    "id": "normal_trichromacy",
    "name": "Normal Trichromacy",
    "category": "Normal Vision",
    "affected_cone": "None (L, M, S all functional)",
    "severity": "None",
    "inheritance": "Normal",
    "approximate_prevalence": "~92% of males, ~99.5% of females",
    "description": "All three types of cone photoreceptors (red, green, and blue) function normally, allowing full differentiation across the visible color spectrum.",
    "common_confusions": [],
    "example_plate_pairs": []
  },
  {
    "id": "deuteranomaly",
    "name": "Deuteranomaly (Green-Weak)",
    "category": "Red-Green Deficiency (Deutan)",
    "affected_cone": "M-cone (shifted toward L-cone)",
    "severity": "Mild / Moderate / Strong (Anomalous Trichromacy)",
    "inheritance": "X-linked recessive",
    "approximate_prevalence": "~5% of males, ~0.35% of females (most common overall)",
    "description": "The most common form of color blindness. M-cones are shifted in sensitivity closer to red L-cones, making greens appear redder and duller.",
    "subtypes": [
      {
        "id": "deuteranomaly_mild",
        "name": "Mild Deuteranomaly",
        "description": "Slight difficulty distinguishing muted reds, greens, and browns, especially in dim light."
      },
      {
        "id": "deuteranomaly_moderate",
        "name": "Moderate Deuteranomaly",
        "description": "Noticeable confusion between green, yellow, orange, and red shades."
      },
      {
        "id": "deuteranomaly_strong",
        "name": "Strong Deuteranomaly",
        "description": "Severe red-green confusion closely resembling deuteranopia in everyday tasks."
      }
    ],
    "common_confusions": [
      "Green vs. Red",
      "Green vs. Brown",
      "Pink vs. Gray",
      "Purple vs. Blue"
    ],
    "example_plate_pairs": [
      {
        "figure": "#d6456b",
        "background": "#3b8a6b",
        "label": "Rose / Teal-Green"
      },
      {
        "figure": "#c94ca8",
        "background": "#3d8546",
        "label": "Magenta / Green"
      }
    ]
  },
  {
    "id": "deuteranopia",
    "name": "Deuteranopia (Green-Blind)",
    "category": "Red-Green Deficiency (Deutan)",
    "affected_cone": "M-cone (completely absent/non-functional)",
    "severity": "Severe (Dichromacy)",
    "inheritance": "X-linked recessive",
    "approximate_prevalence": "~1% of males, ~0.01% of females",
    "description": "Complete absence of functioning green-sensitive M-cones. Reds, oranges, yellows, and greens are perceived as varying shades of yellow-brown or beige, while blues remain distinct.",
    "common_confusions": [
      "Red vs. Green",
      "Orange vs. Yellow-Green",
      "Pink vs. Light Gray",
      "Purple vs. Blue"
    ],
    "example_plate_pairs": [
      {
        "figure": "#cc3e5e",
        "background": "#4a8c57",
        "label": "Red / Green"
      },
      {
        "figure": "#d86996",
        "background": "#666b68",
        "label": "Rose / Neutral Gray"
      }
    ]
  },
  {
    "id": "protanomaly",
    "name": "Protanomaly (Red-Weak)",
    "category": "Red-Green Deficiency (Protan)",
    "affected_cone": "L-cone (shifted toward M-cone)",
    "severity": "Mild / Moderate / Strong (Anomalous Trichromacy)",
    "inheritance": "X-linked recessive",
    "approximate_prevalence": "~1% of males, ~0.02% of females",
    "description": "Red-sensitive L-cones are shifted toward green. Red light appears dimmer and shifted toward green/brown, and pinks or purples can look grayish or blue.",
    "subtypes": [
      {
        "id": "protanomaly_mild",
        "name": "Mild Protanomaly",
        "description": "Subtle dimming of deep reds and slight confusion with dark browns."
      },
      {
        "id": "protanomaly_moderate",
        "name": "Moderate Protanomaly",
        "description": "Reds appear noticeably darker; difficulty separating red, orange, and green."
      },
      {
        "id": "protanomaly_strong",
        "name": "Strong Protanomaly",
        "description": "Deep reds appear almost black; strong confusion resembling protanopia."
      }
    ],
    "common_confusions": [
      "Red vs. Dark Gray/Black",
      "Red vs. Green",
      "Orange vs. Green",
      "Pink vs. Blue/Gray"
    ],
    "example_plate_pairs": [
      {
        "figure": "#b33a3a",
        "background": "#567d46",
        "label": "Deep Red / Olive Green"
      },
      {
        "figure": "#b88ca3",
        "background": "#6d6f6e",
        "label": "Muted Mauve / Gray"
      }
    ]
  },
  {
    "id": "protanopia",
    "name": "Protanopia (Red-Blind)",
    "category": "Red-Green Deficiency (Protan)",
    "affected_cone": "L-cone (completely absent/non-functional)",
    "severity": "Severe (Dichromacy)",
    "inheritance": "X-linked recessive",
    "approximate_prevalence": "~1% of males, ~0.01% of females",
    "description": "Complete absence of functioning red-sensitive L-cones. Pure reds appear very dark (nearly black or dark gray), and red, orange, yellow, and green all compress into similar yellowish/brownish hues.",
    "common_confusions": [
      "Red vs. Black",
      "Dark Red vs. Dark Green/Brown",
      "Violet vs. Blue",
      "Pink vs. Cyan/Gray"
    ],
    "example_plate_pairs": [
      {
        "figure": "#d62828",
        "background": "#4a7c59",
        "label": "Bright Red / Green"
      },
      {
        "figure": "#e07a5f",
        "background": "#5c7a5e",
        "label": "Coral / Sage Green"
      }
    ]
  },
  {
    "id": "tritanomaly",
    "name": "Tritanomaly (Blue-Weak)",
    "category": "Blue-Yellow Deficiency (Tritan)",
    "affected_cone": "S-cone (shifted/weakened)",
    "severity": "Mild to Moderate (Anomalous Trichromacy)",
    "inheritance": "Autosomal dominant (chromosome 7)",
    "approximate_prevalence": "Very rare (~0.01% of population, affects males and females equally)",
    "description": "Blue-sensitive S-cones function abnormally. Blues appear greener, and it becomes difficult to tell yellow and red apart from pink.",
    "common_confusions": [
      "Blue vs. Green",
      "Yellow vs. Pink/Light Red",
      "Dark Blue vs. Black"
    ],
    "example_plate_pairs": [
      {
        "figure": "#2b8cbe",
        "background": "#4ea88a",
        "label": "Blue / Sea Green"
      },
      {
        "figure": "#e6c229",
        "background": "#e07a9a",
        "label": "Yellow / Pink"
      }
    ]
  },
  {
    "id": "tritanopia",
    "name": "Tritanopia (Blue-Blind)",
    "category": "Blue-Yellow Deficiency (Tritan)",
    "affected_cone": "S-cone (completely absent/non-functional)",
    "severity": "Severe (Dichromacy)",
    "inheritance": "Autosomal dominant (chromosome 7)",
    "approximate_prevalence": "Extremely rare (~0.002% - 0.008% of population)",
    "description": "Complete absence of functioning blue-sensitive S-cones. Blues look green, yellows look violet or light gray, and the spectrum is perceived mostly in shades of red, pink, cyan/teal, and gray.",
    "common_confusions": [
      "Blue vs. Green",
      "Yellow vs. Violet/Gray",
      "Orange vs. Pink",
      "Purple vs. Dark Red"
    ],
    "example_plate_pairs": [
      {
        "figure": "#3a5fb8",
        "background": "#349e79",
        "label": "Royal Blue / Teal-Green"
      },
      {
        "figure": "#f2d04e",
        "background": "#9f8cb8",
        "label": "Yellow / Lavender"
      }
    ]
  },
  {
    "id": "blue_cone_monochromacy",
    "name": "Blue-Cone Monochromacy (BCM)",
    "category": "Total Color Blindness (Monochromacy)",
    "affected_cone": "L-cone and M-cone absent/non-functional (only S-cone remains)",
    "severity": "Very Severe",
    "inheritance": "X-linked recessive",
    "approximate_prevalence": "~1 in 100,000 (almost exclusively males)",
    "description": "Only blue-sensitive S-cones function. Color discrimination is severely limited (mostly shades of gray with faint blue/yellow perception), often paired with low visual acuity, light sensitivity (photophobia), and nystagmus.",
    "common_confusions": [
      "All hues except faint blue-yellow luminance differences"
    ],
    "example_plate_pairs": [
      {
        "figure": "#78857a",
        "background": "#6e6f6e",
        "label": "Ultra-Subtle Sage / Gray"
      }
    ]
  },
  {
    "id": "rod_monochromacy",
    "name": "Rod Monochromacy (Complete Achromatopsia)",
    "category": "Total Color Blindness (Monochromacy)",
    "affected_cone": "L, M, and S cones all absent/non-functional (rods only)",
    "severity": "Complete",
    "inheritance": "Autosomal recessive",
    "approximate_prevalence": "~1 in 30,000",
    "description": "Complete absence of functioning cone cells; vision relies solely on rods. Everything is seen strictly in black, white, and shades of gray, accompanied by extreme light sensitivity and reduced visual sharpness.",
    "common_confusions": [
      "All colors (luminance/brightness only)"
    ],
    "example_plate_pairs": [
      {
        "figure": "#8f8f8f",
        "background": "#6e6e6e",
        "label": "Grayscale Luminance Test"
      }
    ]
  },
  {
    "id": "incomplete_achromatopsia",
    "name": "Incomplete Achromatopsia",
    "category": "Total Color Blindness (Monochromacy)",
    "affected_cone": "L, M, and S cones severely impaired with residual function",
    "severity": "Severe",
    "inheritance": "Autosomal recessive",
    "approximate_prevalence": "Rare (subset of achromatopsia cases)",
    "description": "Similar to complete achromatopsia, but the individual retains minimal residual cone function allowing faint perception of certain very bright or high-contrast colors.",
    "common_confusions": [
      "Most colors except strong brightness contrasts"
    ],
    "example_plate_pairs": []
  },
  {
    "id": "cone_monochromacy",
    "name": "Cone Monochromacy (Green or Red Cone Only)",
    "category": "Total Color Blindness (Monochromacy)",
    "affected_cone": "Two cone types absent (only L-cone or only M-cone remains)",
    "severity": "Very Severe",
    "inheritance": "Extremely rare genetic condition",
    "approximate_prevalence": "Fewer than 1 in 1,000,000",
    "description": "Exceptionally rare form where only one cone type functions (either red or green). Visual acuity is typically closer to normal than in rod monochromacy, but color perception is effectively monochromatic.",
    "common_confusions": [
      "All colors (single-cone brightness perception)"
    ],
    "example_plate_pairs": []
  },
  {
    "id": "cerebral_achromatopsia",
    "name": "Cerebral Achromatopsia (Acquired)",
    "category": "Acquired / Neurological",
    "affected_cone": "Retinal cones are intact; visual cortex (area V4) damaged",
    "severity": "Variable to Complete",
    "inheritance": "Acquired (stroke, head trauma, tumor, or neurological damage)",
    "approximate_prevalence": "Rare (non-congenital)",
    "description": "Loss of color vision caused by damage to the brain's color-processing center rather than the eyes. Individuals see the world in washed-out grays despite having healthy retinas.",
    "common_confusions": [
      "All colors depending on lesion severity"
    ],
    "example_plate_pairs": []
  }
];
