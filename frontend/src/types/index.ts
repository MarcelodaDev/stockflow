export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'creatina' | 'proteina' | 'salud' | 'otros';
  image: string;
}

export interface Combo {
  id: string;
  name: string;
  products: Product[];
  totalPrice: number;
  discountPrice: number;
  description?: string;
}
