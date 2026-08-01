import type { Product } from '../types';

import imgOmega3 from '../assets/products/Omega 3 vivanaturals.png';
import imgOmegaSaxofit from '../assets/products/OMEGA-3-60CAPS Saxofit.png';
import imgSelenio from '../assets/products/selenio-thorne-Photoroom.png';
import imgMagnesio from '../assets/products/WINDMILL-MAGNESIUM-CITRATE-60-CAPSULAS.png';
import imgIsoHoch from '../assets/products/hoch-sport-isolate-premium-2-libras.png';
import imgWheyHoch from '../assets/products/hoch-whey-protein-productos.png';
import imgCreaDragon from '../assets/products/Dragon-Pharma-Creatina-300-Gr.-NI-Photoroom.png';
import imgCreaRC from '../assets/products/RC-Creatina-XS-300-Gr.-600x600-Photoroom.png';
import imgCreaNutrex from '../assets/products/nutrex 300g-Photoroom.png';
import imgCrispBar from '../assets/products/Crisp-Bar-45-Gr-Cookies-Cream-Photoroom.png';
import imgPreentreno from '../assets/products/serviciopreentreno-Photoroom.png';

export const products: Product[] = [
  // Salud y Bienestar
  {
    id: 'salud-1',
    name: 'Omega-3 VivaNaturals 180 caps',
    description: 'Aceite de pescado de triple potencia, 2500mg con 1400mg EPA y 480mg DHA.',
    price: 80.00,
    category: 'salud',
    image: imgOmega3
  },
  {
    id: 'salud-2',
    name: 'Selenio Thorne 60 caps',
    description: 'Selenometionina de alta biodisponibilidad para soporte antioxidante y tiroideo.',
    price: 28.00,
    category: 'salud',
    image: imgSelenio
  },
  {
    id: 'salud-3',
    name: 'Citrato de Magnesio Windmill 60 caps',
    description: 'Mineral esencial para la función muscular, nerviosa y el descanso.',
    price: 20.00,
    category: 'salud',
    image: imgMagnesio
  },
  {
    id: 'salud-4',
    name: 'Omega 3 Saxofit 60 caps',
    description: 'Suplemento de aceite de pescado esencial para la salud cardiovascular.',
    price: 20.00,
    category: 'salud',
    image: imgOmegaSaxofit
  },

  // Proteínas
  {
    id: 'prot-1',
    name: 'ISO Premium Hoch 1kg',
    description: 'Proteína aislada de suero de máxima pureza, 25g de proteína por servicio.',
    price: 55.00,
    category: 'proteina',
    image: imgIsoHoch
  },
  {
    id: 'prot-2',
    name: 'Proteína Hoch Regular 1kg',
    description: 'Whey Protein concentrada ideal para recuperación muscular post-entreno.',
    price: 40.00,
    category: 'proteina',
    image: imgWheyHoch
  },

  // Creatinas
  {
    id: 'crea-1',
    name: 'Creatina Dragon Pharma 300g',
    description: '100% Monohidrato de Creatina pura, aumenta fuerza y potencia.',
    price: 35.00,
    category: 'creatina',
    image: imgCreaDragon
  },
  {
    id: 'crea-2',
    name: 'Creatina Ronnie Coleman RC 300g',
    description: 'Creatina XS micronizada para una absorción superior y rendimiento máximo.',
    price: 28.00,
    category: 'creatina',
    image: imgCreaRC
  },
  {
    id: 'crea-3',
    name: 'Creatina Nutrex 300g',
    description: 'Creatine Drive monohidratada, pureza garantizada para atletas.',
    price: 25.00,
    category: 'creatina',
    image: imgCreaNutrex
  },

  // Otros
  {
    id: 'otro-1',
    name: 'Protein Crisp Bar Integral Medica',
    description: 'Barra de proteína crocante con 13g de proteína, ideal snack saludable.',
    price: 3.00,
    category: 'otros',
    image: imgCrispBar
  },
  {
    id: 'otro-2',
    name: 'Psychotic Rojo (Serving)',
    description: 'Servicio individual de pre-entreno de alta estimulación y energía.',
    price: 3.00,
    category: 'otros',
    image: imgPreentreno
  },
  {
    id: 'otro-3',
    name: 'Psychotic Dorado (Serving)',
    description: 'Fórmula premium de pre-entreno para enfoque y bombeo extremo.',
    price: 3.00,
    category: 'otros',
    image: imgPreentreno
  }
];
