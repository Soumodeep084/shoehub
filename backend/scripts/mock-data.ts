// export interface Category {
//     id: string;
//     name: string;
//     slug: string;
//     imageUrl: string;
//     description: string;
//     isActive: boolean;
//     createdAt: Date;
//     updatedAt: Date;
// }

// export interface Product {
//     id: string;
//     categoryId: string;
//     name: string;
//     slug: string;
//     brand: string;
//     description: string;
//     basePrice: number;
//     salePrice: number;
//     discountPercent: number;
//     stock: number;
//     sku: string;
//     averageRating: number;
//     ratingCount: number;
//     soldCount: number;
//     isFeatured: boolean;
//     isNew: boolean;
//     isActive: boolean;
//     createdById: string | null;
//     createdAt: Date;
//     updatedAt: Date;
// }

// export interface ProductImage {
//     id: string;
//     productId: string;
//     imageUrl: string;
//     storagePath: string;
//     isPrimary: boolean;
//     sortOrder: number;
//     createdAt: Date;
// }

// export interface ProductVariant {
//     id: string;
//     productId: string;
//     size: string;
//     color: string;
//     stock: number;
//     extraPrice: number;
//     createdAt: Date;
// }

// export const categories: Category[] = [
//     {
//         id: "cat_1",
//         name: "Running",
//         slug: "running",
//         imageUrl:
//             "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
//         description: "Performance running sneakers",
//         isActive: true,
//         createdAt: new Date(),
//         updatedAt: new Date(),
//     },
//     {
//         id: "cat_2",
//         name: "Basketball",
//         slug: "basketball",
//         imageUrl:
//             "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2",
//         description: "Basketball sneakers",
//         isActive: true,
//         createdAt: new Date(),
//         updatedAt: new Date(),
//     },
//     {
//         id: "cat_3",
//         name: "Lifestyle",
//         slug: "lifestyle",
//         imageUrl:
//             "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519",
//         description: "Everyday lifestyle sneakers",
//         isActive: true,
//         createdAt: new Date(),
//         updatedAt: new Date(),
//     },
// ];


// export const products: Product[] = [
//     {
//         id: "prod_1",
//         categoryId: "cat_3",
//         name: "Nike Air Max Pulse",
//         slug: "nike-air-max-pulse",
//         brand: "Nike",
//         description: "Comfortable lifestyle sneaker with Air Max cushioning.",
//         basePrice: 12999,
//         salePrice: 9999,
//         discountPercent: 23,
//         stock: 48,
//         sku: "NIKE-PULSE-001",
//         averageRating: 4.8,
//         ratingCount: 342,
//         soldCount: 1280,
//         isFeatured: true,
//         isNew: true,
//         isActive: true,
//         createdById: null,
//         createdAt: new Date(),
//         updatedAt: new Date(),
//     },

//     {
//         id: "prod_2",
//         categoryId: "cat_1",
//         name: "Adidas Ultraboost Light",
//         slug: "adidas-ultraboost-light",
//         brand: "Adidas",
//         description:
//             "Responsive running shoe with premium cushioning.",
//         basePrice: 14999,
//         salePrice: 11999,
//         discountPercent: 20,
//         stock: 32,
//         sku: "ADIDAS-UB-001",
//         averageRating: 4.7,
//         ratingCount: 516,
//         soldCount: 2104,
//         isFeatured: true,
//         isNew: false,
//         isActive: true,
//         createdById: null,
//         createdAt: new Date(),
//         updatedAt: new Date(),
//     },

//     {
//         id: "prod_3",
//         categoryId: "cat_2",
//         name: "Jordan 1 Mid Chicago",
//         slug: "jordan-1-mid-chicago",
//         brand: "Jordan",
//         description:
//             "Classic basketball sneaker inspired by the original Chicago colorway.",
//         basePrice: 15999,
//         salePrice: 15999,
//         discountPercent: 0,
//         stock: 21,
//         sku: "JORDAN-MID-001",
//         averageRating: 4.9,
//         ratingCount: 842,
//         soldCount: 3560,
//         isFeatured: true,
//         isNew: false,
//         isActive: true,
//         createdById: null,
//         createdAt: new Date(),
//         updatedAt: new Date(),
//     },

//     {
//         id: "prod_4",
//         categoryId: "cat_3",
//         name: "New Balance 9060",
//         slug: "new-balance-9060",
//         brand: "New Balance",
//         description:
//             "Modern lifestyle sneaker with premium comfort.",
//         basePrice: 13999,
//         salePrice: 10999,
//         discountPercent: 21,
//         stock: 17,
//         sku: "NB-9060-001",
//         averageRating: 4.6,
//         ratingCount: 228,
//         soldCount: 914,
//         isFeatured: false,
//         isNew: true,
//         isActive: true,
//         createdById: null,
//         createdAt: new Date(),
//         updatedAt: new Date(),
//     },
// ];


// export const productImages: ProductImage[] = [
//     {
//         id: "img_1",
//         productId: "prod_1",
//         imageUrl:
//             "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
//         storagePath: "products/nike-air-max-pulse/1.jpg",
//         isPrimary: true,
//         sortOrder: 1,
//         createdAt: new Date(),
//     },

//     {
//         id: "img_2",
//         productId: "prod_1",
//         imageUrl:
//             "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519",

//         storagePath: "products/nike-air-max-pulse/2.jpg",
//         isPrimary: false,
//         sortOrder: 2,
//         createdAt: new Date(),
//     },

//     {
//         id: "img_3",
//         productId: "prod_2",
//         imageUrl:
//             "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519",
//         storagePath: "products/adidas-ultraboost/1.jpg",
//         isPrimary: true,
//         sortOrder: 1,
//         createdAt: new Date(),
//     },

//     {
//         id: "img_4",
//         productId: "prod_3",
//         imageUrl:
//             "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2",
//         storagePath: "products/jordan-mid/1.jpg",
//         isPrimary: true,
//         sortOrder: 1,
//         createdAt: new Date(),
//     },
// ];


// export const productVariants: ProductVariant[] = [
//     {
//         id: "variant_1",
//         productId: "prod_1",
//         size: "7",
//         color: "Black",
//         stock: 10,
//         extraPrice: 0,
//         createdAt: new Date(),
//     },

//     {
//         id: "variant_2",
//         productId: "prod_1",
//         size: "8",
//         color: "Black",
//         stock: 12,
//         extraPrice: 0,
//         createdAt: new Date(),
//     },

//     {
//         id: "variant_3",
//         productId: "prod_1",
//         size: "9",
//         color: "Black",
//         stock: 15,
//         extraPrice: 0,
//         createdAt: new Date(),
//     },

//     {
//         id: "variant_4",
//         productId: "prod_2",
//         size: "8",
//         color: "White",
//         stock: 7,
//         extraPrice: 0,
//         createdAt: new Date(),
//     },

//     {
//         id: "variant_5",
//         productId: "prod_2",
//         size: "9",
//         color: "White",
//         stock: 10,
//         extraPrice: 0,
//         createdAt: new Date(),
//     },

//     {
//         id: "variant_6",
//         productId: "prod_3",
//         size: "10",
//         color: "Red",
//         stock: 5,
//         extraPrice: 500,
//         createdAt: new Date(),
//     },
// ];