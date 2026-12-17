import { z } from "zod";
import { prisma } from "@/lib/prisma";

export interface ProductCard {
  id: string;
  name: string;
  slug: string;
  brand: string;
  salePrice: number;
  basePrice: number;
  discountPercent: number;
  imageUrl?: string;
  inStock: boolean;
  rating: number;
  availableSizes?: string[];
  availableColors?: string[];
}

export interface ToolContext {
  userId: string;
  userName?: string;
}

export interface ToolExecutionResult {
  data: Record<string, unknown>;
  productCards?: ProductCard[];
  suggestedPrompts?: string[];
}

// ─────────────────────────────────────────────────────────────
// 1. Tool Schemas (Strict Zod validation)
// ─────────────────────────────────────────────────────────────

export const searchProductsSchema = z.object({
  query: z.string().optional().describe("Search keyword for product name, brand, or description"),
  categorySlug: z.string().optional().describe("Category slug (e.g. 'running', 'basketball', 'lifestyle')"),
  brand: z.string().optional().describe("Brand filter (e.g. 'Nike', 'Adidas', 'Jordan', 'New Balance', 'Puma')"),
  minPrice: z.number().min(0).optional().describe("Minimum sale price in INR"),
  maxPrice: z.number().min(0).optional().describe("Maximum sale price in INR"),
  color: z.string().optional().describe("Sneaker color (e.g. 'Black', 'White', 'Red', 'Blue')"),
  size: z.string().optional().describe("Shoe size (e.g. '7', '8', '9', '10', '11')"),
  inStockOnly: z.boolean().optional().default(true).describe("Whether to return in-stock products only"),
  limit: z.number().min(1).max(10).optional().default(5).describe("Maximum number of products to return"),
}).strict();

export const getProductDetailsSchema = z.object({
  productId: z.string().optional().describe("UUID of the product"),
  slug: z.string().optional().describe("Slug of the product (e.g. 'nike-air-max-pulse')"),
}).strict();

export const getCustomerCartSchema = z.object({}).strict();

export const addToCartSchema = z.object({
  productId: z.string().describe("ID of the product to add"),
  size: z.string().describe("Shoe size (e.g. '8', '9', '10')"),
  color: z.string().optional().describe("Shoe color if multiple are available"),
  quantity: z.number().int().min(1).max(5).optional().default(1).describe("Quantity to add"),
}).strict();

export const removeFromCartSchema = z.object({
  productId: z.string().optional().describe("Product ID to remove from cart"),
  variantId: z.string().optional().describe("Specific variant ID to remove from cart"),
}).strict();

export const getCustomerWishlistSchema = z.object({}).strict();

export const addToWishlistSchema = z.object({
  productId: z.string().describe("Product ID to add to wishlist"),
}).strict();

export const removeFromWishlistSchema = z.object({
  productId: z.string().describe("Product ID to remove from wishlist"),
}).strict();

export const getCustomerOrdersSchema = z.object({
  orderNumber: z.string().optional().describe("Specific order number (e.g. 'ORD-...')"),
  limit: z.number().min(1).max(10).optional().default(5).describe("Max number of recent orders to fetch"),
}).strict();

export const getSupportInfoSchema = z.object({
  topic: z
    .enum(["contact", "returns", "shipping", "general"])
    .optional()
    .default("general")
    .describe("Specific support topic"),
}).strict();

// ─────────────────────────────────────────────────────────────
// 2. Groq Tool Definitions (Function Calling specs)
// ─────────────────────────────────────────────────────────────

export const CHATBOT_TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "search_products",
      description: "Search and filter ShoeHub sneaker catalog by keyword, brand, category, price, size, and color.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search keyword" },
          categorySlug: { type: "string", description: "Category slug (e.g. 'running', 'basketball', 'lifestyle')" },
          brand: { type: "string", description: "Brand name (e.g. Nike, Adidas, Jordan)" },
          minPrice: { type: "number", description: "Minimum price in INR" },
          maxPrice: { type: "number", description: "Maximum price in INR" },
          color: { type: "string", description: "Color name" },
          size: { type: "string", description: "Shoe size number" },
          inStockOnly: { type: "boolean", description: "Only return products in stock" },
          limit: { type: "number", description: "Max results (1 to 10)" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_product_details",
      description: "Get detailed information about a sneaker including variants, available sizes, description, and ratings.",
      parameters: {
        type: "object",
        properties: {
          productId: { type: "string", description: "Unique product ID" },
          slug: { type: "string", description: "Product slug identifier" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_customer_cart",
      description: "Retrieve items in the authenticated customer's shopping cart with sizes, quantities, and subtotal.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_to_cart",
      description: "Add a specific sneaker and size to the authenticated customer's shopping cart.",
      parameters: {
        type: "object",
        properties: {
          productId: { type: "string", description: "Product ID" },
          size: { type: "string", description: "Shoe size (e.g. '8', '9', '10')" },
          color: { type: "string", description: "Shoe color if applicable" },
          quantity: { type: "number", description: "Quantity to add (default 1)" },
        },
        required: ["productId", "size"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "remove_from_cart",
      description: "Remove an item or variant from the authenticated customer's shopping cart.",
      parameters: {
        type: "object",
        properties: {
          productId: { type: "string", description: "Product ID to remove" },
          variantId: { type: "string", description: "Specific variant ID to remove" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_customer_wishlist",
      description: "Retrieve the authenticated customer's saved wishlist sneakers.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "add_to_wishlist",
      description: "Save a sneaker to the authenticated customer's wishlist.",
      parameters: {
        type: "object",
        properties: {
          productId: { type: "string", description: "Product ID" },
        },
        required: ["productId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "remove_from_wishlist",
      description: "Remove a sneaker from the authenticated customer's wishlist.",
      parameters: {
        type: "object",
        properties: {
          productId: { type: "string", description: "Product ID" },
        },
        required: ["productId"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_customer_orders",
      description: "Retrieve the authenticated customer's recent orders, order status, tracking, and delivery progress.",
      parameters: {
        type: "object",
        properties: {
          orderNumber: { type: "string", description: "Specific order number" },
          limit: { type: "number", description: "Number of orders to retrieve" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_support_info",
      description: "Get ShoeHub customer support contact details, business hours, and return/refund policies.",
      parameters: {
        type: "object",
        properties: {
          topic: {
            type: "string",
            enum: ["contact", "returns", "shipping", "general"],
            description: "Topic of support",
          },
        },
      },
    },
  },
];

// ─────────────────────────────────────────────────────────────
// 3. Database-Backed Tool Implementations
// ─────────────────────────────────────────────────────────────

export async function executeToolCall(
  toolName: string,
  rawArgs: Record<string, unknown>,
  ctx: ToolContext
): Promise<ToolExecutionResult> {
  switch (toolName) {
    case "search_products": {
      const parsed = searchProductsSchema.parse(rawArgs);
      return await searchProductsTool(parsed);
    }
    case "get_product_details": {
      const parsed = getProductDetailsSchema.parse(rawArgs);
      return await getProductDetailsTool(parsed);
    }
    case "get_customer_cart": {
      getCustomerCartSchema.parse(rawArgs);
      return await getCustomerCartTool(ctx);
    }
    case "add_to_cart": {
      const parsed = addToCartSchema.parse(rawArgs);
      return await addToCartTool(parsed, ctx);
    }
    case "remove_from_cart": {
      const parsed = removeFromCartSchema.parse(rawArgs);
      return await removeFromCartTool(parsed, ctx);
    }
    case "get_customer_wishlist": {
      getCustomerWishlistSchema.parse(rawArgs);
      return await getCustomerWishlistTool(ctx);
    }
    case "add_to_wishlist": {
      const parsed = addToWishlistSchema.parse(rawArgs);
      return await addToWishlistTool(parsed, ctx);
    }
    case "remove_from_wishlist": {
      const parsed = removeFromWishlistSchema.parse(rawArgs);
      return await removeFromWishlistTool(parsed, ctx);
    }
    case "get_customer_orders": {
      const parsed = getCustomerOrdersSchema.parse(rawArgs);
      return await getCustomerOrdersTool(parsed, ctx);
    }
    case "get_support_info": {
      const parsed = getSupportInfoSchema.parse(rawArgs);
      return await getSupportInfoTool(parsed);
    }
    default:
      throw new Error(`Unknown tool name: ${toolName}`);
  }
}

// ── Search Products ───────────────────────────────────────────
async function searchProductsTool(args: z.infer<typeof searchProductsSchema>): Promise<ToolExecutionResult> {
  const whereClause: Record<string, unknown> = {
    isDeleted: false,
    isActive: true,
  };

  if (args.query) {
    whereClause.OR = [
      { name: { contains: args.query, mode: "insensitive" } },
      { brand: { contains: args.query, mode: "insensitive" } },
      { description: { contains: args.query, mode: "insensitive" } },
    ];
  }

  if (args.brand) {
    whereClause.brand = { equals: args.brand, mode: "insensitive" };
  }

  if (args.categorySlug) {
    whereClause.category = { slug: args.categorySlug };
  }

  if (args.minPrice !== undefined || args.maxPrice !== undefined) {
    whereClause.salePrice = {
      ...(args.minPrice !== undefined ? { gte: args.minPrice } : {}),
      ...(args.maxPrice !== undefined ? { lte: args.maxPrice } : {}),
    };
  }

  // Variant level filtering (size, color, stock)
  const variantConditions: Record<string, unknown> = {};
  if (args.size) {
    variantConditions.size = { equals: args.size };
  }
  if (args.color) {
    variantConditions.color = { equals: args.color, mode: "insensitive" };
  }
  if (args.inStockOnly) {
    variantConditions.stock = { gt: 0 };
  }

  if (Object.keys(variantConditions).length > 0) {
    whereClause.variants = {
      some: variantConditions,
    };
  }

  const products = await prisma.product.findMany({
    where: whereClause,
    take: args.limit,
    include: {
      images: { orderBy: { isPrimary: "desc" } },
      variants: true,
      category: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { soldCount: "desc" },
  });

  const productCards: ProductCard[] = products.map((p) => {
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const primaryImg = p.images.find((img) => img.isPrimary) || p.images[0];
    const uniqueSizes = Array.from(new Set(p.variants.map((v) => v.size)));
    const uniqueColors = Array.from(new Set(p.variants.map((v) => v.color)));

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      salePrice: Number(p.salePrice),
      basePrice: Number(p.basePrice),
      discountPercent: p.discountPercent,
      imageUrl: primaryImg?.imageUrl,
      inStock: totalStock > 0,
      rating: Number(p.averageRating),
      availableSizes: uniqueSizes,
      availableColors: uniqueColors,
    };
  });

  const suggestedPrompts =
    productCards.length > 0
      ? [
          `Tell me more about ${productCards[0].name}`,
          `Do you have size 9 in stock for ${productCards[0].name}?`,
          "Show me running shoes on sale",
        ]
      : ["Show popular basketball shoes", "Browse Nike sneakers", "Check latest deals"];

  return {
    data: {
      count: productCards.length,
      products: productCards.map((p) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        price: `₹${p.salePrice}`,
        originalPrice: `₹${p.basePrice}`,
        discount: p.discountPercent > 0 ? `${p.discountPercent}% OFF` : "None",
        rating: p.rating,
        inStock: p.inStock,
        sizes: p.availableSizes?.join(", "),
        colors: p.availableColors?.join(", "),
      })),
    },
    productCards,
    suggestedPrompts,
  };
}

// ── Get Product Details ───────────────────────────────────────
async function getProductDetailsTool(args: z.infer<typeof getProductDetailsSchema>): Promise<ToolExecutionResult> {
  if (!args.productId && !args.slug) {
    return {
      data: { error: "Either productId or slug must be provided" },
    };
  }

  const product = await prisma.product.findFirst({
    where: {
      ...(args.productId ? { id: args.productId } : {}),
      ...(args.slug ? { slug: args.slug } : {}),
      isDeleted: false,
    },
    include: {
      images: { orderBy: { isPrimary: "desc" } },
      variants: true,
      category: true,
      reviews: {
        take: 3,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { firstName: true } } },
      },
    },
  });

  if (!product) {
    return {
      data: { message: "Product not found." },
    };
  }

  const primaryImg = product.images.find((img) => img.isPrimary) || product.images[0];
  const uniqueSizes = Array.from(new Set(product.variants.map((v) => v.size)));
  const uniqueColors = Array.from(new Set(product.variants.map((v) => v.color)));
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);

  const card: ProductCard = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    salePrice: Number(product.salePrice),
    basePrice: Number(product.basePrice),
    discountPercent: product.discountPercent,
    imageUrl: primaryImg?.imageUrl,
    inStock: totalStock > 0,
    rating: Number(product.averageRating),
    availableSizes: uniqueSizes,
    availableColors: uniqueColors,
  };

  return {
    data: {
      id: product.id,
      name: product.name,
      brand: product.brand,
      description: product.description,
      category: product.category.name,
      salePrice: Number(product.salePrice),
      basePrice: Number(product.basePrice),
      discountPercent: product.discountPercent,
      rating: Number(product.averageRating),
      ratingCount: product.ratingCount,
      totalStock,
      variants: product.variants.map((v) => ({
        variantId: v.id,
        size: v.size,
        color: v.color,
        stock: v.stock,
      })),
      recentReviews: product.reviews.map((r) => ({
        reviewer: r.user.firstName,
        rating: r.rating,
        comment: r.comment,
      })),
    },
    productCards: [card],
    suggestedPrompts: [
      `Add size ${uniqueSizes[0] || "9"} to my cart`,
      `Add to my wishlist`,
      `Show similar ${product.brand} sneakers`,
    ],
  };
}

// ── Get Customer Cart ─────────────────────────────────────────
async function getCustomerCartTool(ctx: ToolContext): Promise<ToolExecutionResult> {
  const cartItems = await prisma.cart.findMany({
    where: { userId: ctx.userId },
    include: {
      product: {
        include: {
          images: { orderBy: { isPrimary: "desc" } },
        },
      },
      variant: true,
    },
    orderBy: { createdAt: "desc" },
  });

  let subtotal = 0;
  const items = cartItems.map((item) => {
    const itemTotal = Number(item.product.salePrice) * item.quantity;
    subtotal += itemTotal;
    const img = item.product.images.find((i) => i.isPrimary) || item.product.images[0];

    return {
      cartId: item.id,
      productId: item.productId,
      variantId: item.variantId,
      name: item.product.name,
      brand: item.product.brand,
      size: item.variant.size,
      color: item.variant.color,
      quantity: item.quantity,
      unitPrice: Number(item.product.salePrice),
      totalPrice: itemTotal,
      imageUrl: img?.imageUrl,
      availableStock: item.variant.stock,
    };
  });

  const cards: ProductCard[] = cartItems.map((ci) => ({
    id: ci.product.id,
    name: ci.product.name,
    slug: ci.product.slug,
    brand: ci.product.brand,
    salePrice: Number(ci.product.salePrice),
    basePrice: Number(ci.product.basePrice),
    discountPercent: ci.product.discountPercent,
    imageUrl: (ci.product.images.find((i) => i.isPrimary) || ci.product.images[0])?.imageUrl,
    inStock: ci.variant.stock >= ci.quantity,
    rating: Number(ci.product.averageRating),
  }));

  return {
    data: {
      itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: `₹${subtotal}`,
      items,
    },
    productCards: cards,
    suggestedPrompts: [
      "What are the available delivery options?",
      "Do you have any discount coupons?",
      "Show my recent orders",
    ],
  };
}

// ── Add to Cart ───────────────────────────────────────────────
async function addToCartTool(
  args: z.infer<typeof addToCartSchema>,
  ctx: ToolContext
): Promise<ToolExecutionResult> {
  const product = await prisma.product.findUnique({
    where: { id: args.productId },
    include: {
      variants: true,
      images: { orderBy: { isPrimary: "desc" } },
    },
  });

  if (!product || product.isDeleted || !product.isActive) {
    return { data: { success: false, message: "Product not found or currently unavailable." } };
  }

  // Match variant by size and optionally color
  let variant = product.variants.find(
    (v) =>
      v.size.toLowerCase() === args.size.toLowerCase() &&
      (!args.color || v.color.toLowerCase() === args.color.toLowerCase())
  );

  if (!variant && !args.color && product.variants.length > 0) {
    variant = product.variants.find((v) => v.size.toLowerCase() === args.size.toLowerCase());
  }

  if (!variant) {
    const availableSizes = Array.from(new Set(product.variants.filter((v) => v.stock > 0).map((v) => v.size)));
    return {
      data: {
        success: false,
        message: `Size ${args.size} is not available for this sneaker. Available sizes with stock: ${availableSizes.join(", ") || "None"}`,
      },
    };
  }

  if (variant.stock < args.quantity) {
    return {
      data: {
        success: false,
        message: `Only ${variant.stock} units available in size ${variant.size}. Cannot add ${args.quantity} to cart.`,
      },
    };
  }

  // Check if item already exists in customer's cart
  const existingCartItem = await prisma.cart.findUnique({
    where: {
      userId_variantId: {
        userId: ctx.userId,
        variantId: variant.id,
      },
    },
  });

  let totalQty = args.quantity;
  if (existingCartItem) {
    totalQty += existingCartItem.quantity;
    if (totalQty > variant.stock) {
      return {
        data: {
          success: false,
          message: `You already have ${existingCartItem.quantity} in your cart. Only ${variant.stock} units are in stock.`,
        },
      };
    }

    await prisma.cart.update({
      where: { id: existingCartItem.id },
      data: { quantity: totalQty },
    });
  } else {
    await prisma.cart.create({
      data: {
        userId: ctx.userId,
        productId: product.id,
        variantId: variant.id,
        quantity: args.quantity,
      },
    });
  }

  const primaryImg = product.images.find((i) => i.isPrimary) || product.images[0];
  const card: ProductCard = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    salePrice: Number(product.salePrice),
    basePrice: Number(product.basePrice),
    discountPercent: product.discountPercent,
    imageUrl: primaryImg?.imageUrl,
    inStock: true,
    rating: Number(product.averageRating),
  };

  return {
    data: {
      success: true,
      action: "ADDED_TO_CART",
      productName: product.name,
      size: variant.size,
      quantityAdded: args.quantity,
      totalQuantityInCart: totalQty,
      price: `₹${product.salePrice}`,
    },
    productCards: [card],
    suggestedPrompts: ["View my cart", "Checkout my order", "Show other Nike sneakers"],
  };
}

// ── Remove from Cart ──────────────────────────────────────────
async function removeFromCartTool(
  args: z.infer<typeof removeFromCartSchema>,
  ctx: ToolContext
): Promise<ToolExecutionResult> {
  if (!args.productId && !args.variantId) {
    return { data: { success: false, message: "Please specify which item to remove from cart." } };
  }

  const cartItem = await prisma.cart.findFirst({
    where: {
      userId: ctx.userId,
      ...(args.variantId ? { variantId: args.variantId } : {}),
      ...(args.productId ? { productId: args.productId } : {}),
    },
    include: { product: true },
  });

  if (!cartItem) {
    return { data: { success: false, message: "Item not found in your cart." } };
  }

  await prisma.cart.delete({
    where: { id: cartItem.id },
  });

  return {
    data: {
      success: true,
      action: "REMOVED_FROM_CART",
      productName: cartItem.product.name,
      message: `${cartItem.product.name} removed from your cart.`,
    },
    suggestedPrompts: ["View my cart", "Search more sneakers"],
  };
}

// ── Get Customer Wishlist ─────────────────────────────────────
async function getCustomerWishlistTool(ctx: ToolContext): Promise<ToolExecutionResult> {
  const wishlist = await prisma.wishlist.findMany({
    where: { userId: ctx.userId },
    include: {
      product: {
        include: {
          images: { orderBy: { isPrimary: "desc" } },
          variants: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const cards: ProductCard[] = wishlist.map((w) => {
    const p = w.product;
    const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
    const img = p.images.find((i) => i.isPrimary) || p.images[0];
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      salePrice: Number(p.salePrice),
      basePrice: Number(p.basePrice),
      discountPercent: p.discountPercent,
      imageUrl: img?.imageUrl,
      inStock: totalStock > 0,
      rating: Number(p.averageRating),
    };
  });

  return {
    data: {
      count: wishlist.length,
      items: cards.map((c) => ({
        id: c.id,
        name: c.name,
        brand: c.brand,
        price: `₹${c.salePrice}`,
        inStock: c.inStock,
      })),
    },
    productCards: cards,
    suggestedPrompts: [
      cards.length > 0 ? `Add ${cards[0].name} to cart` : "Search popular sneakers",
      "Check current sales and offers",
    ],
  };
}

// ── Add to Wishlist ───────────────────────────────────────────
async function addToWishlistTool(
  args: z.infer<typeof addToWishlistSchema>,
  ctx: ToolContext
): Promise<ToolExecutionResult> {
  const product = await prisma.product.findUnique({
    where: { id: args.productId },
    include: { images: { orderBy: { isPrimary: "desc" } } },
  });

  if (!product || product.isDeleted) {
    return { data: { success: false, message: "Product not found." } };
  }

  const existing = await prisma.wishlist.findUnique({
    where: {
      userId_productId: {
        userId: ctx.userId,
        productId: product.id,
      },
    },
  });

  if (existing) {
    return {
      data: {
        success: true,
        alreadyInWishlist: true,
        message: `${product.name} is already saved in your wishlist.`,
      },
    };
  }

  await prisma.wishlist.create({
    data: {
      userId: ctx.userId,
      productId: product.id,
    },
  });

  const img = product.images.find((i) => i.isPrimary) || product.images[0];
  const card: ProductCard = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    salePrice: Number(product.salePrice),
    basePrice: Number(product.basePrice),
    discountPercent: product.discountPercent,
    imageUrl: img?.imageUrl,
    inStock: true,
    rating: Number(product.averageRating),
  };

  return {
    data: {
      success: true,
      action: "ADDED_TO_WISHLIST",
      productName: product.name,
      message: `${product.name} added to your wishlist.`,
    },
    productCards: [card],
    suggestedPrompts: ["Show my wishlist", "View my cart"],
  };
}

// ── Remove from Wishlist ──────────────────────────────────────
async function removeFromWishlistTool(
  args: z.infer<typeof removeFromWishlistSchema>,
  ctx: ToolContext
): Promise<ToolExecutionResult> {
  const item = await prisma.wishlist.findUnique({
    where: {
      userId_productId: {
        userId: ctx.userId,
        productId: args.productId,
      },
    },
    include: { product: true },
  });

  if (!item) {
    return { data: { success: false, message: "Product was not in your wishlist." } };
  }

  await prisma.wishlist.delete({
    where: {
      userId_productId: {
        userId: ctx.userId,
        productId: args.productId,
      },
    },
  });

  return {
    data: {
      success: true,
      action: "REMOVED_FROM_WISHLIST",
      productName: item.product.name,
      message: `${item.product.name} removed from your wishlist.`,
    },
    suggestedPrompts: ["Show my wishlist", "Browse sneakers"],
  };
}

// ── Get Customer Orders ───────────────────────────────────────
async function getCustomerOrdersTool(
  args: z.infer<typeof getCustomerOrdersSchema>,
  ctx: ToolContext
): Promise<ToolExecutionResult> {
  const orders = await prisma.order.findMany({
    where: {
      userId: ctx.userId,
      ...(args.orderNumber ? { orderNumber: args.orderNumber } : {}),
    },
    take: args.limit,
    include: {
      items: true,
      events: { orderBy: { createdAt: "desc" }, take: 3 },
    },
    orderBy: { createdAt: "desc" },
  });

  if (orders.length === 0) {
    return {
      data: {
        count: 0,
        message: args.orderNumber
          ? `Order #${args.orderNumber} not found under your account.`
          : "You do not have any past orders yet.",
      },
      suggestedPrompts: ["Browse sneakers", "Show trending shoes"],
    };
  }

  const formattedOrders = orders.map((o) => ({
    orderNumber: o.orderNumber,
    status: o.status,
    deliveryStatus: o.deliveryStatus || "PENDING",
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    totalAmount: `₹${o.totalAmount}`,
    placedAt: o.createdAt.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    items: o.items.map((i) => ({
      name: i.productName,
      brand: i.productBrand,
      size: i.size,
      quantity: i.quantity,
      price: `₹${i.unitPrice}`,
    })),
    recentEvent: o.events[0]?.title || null,
  }));

  return {
    data: {
      count: formattedOrders.length,
      orders: formattedOrders,
    },
    suggestedPrompts: [
      `Track delivery for ${orders[0].orderNumber}`,
      "What is your return policy?",
      "Contact customer support",
    ],
  };
}

// ── Support Information ───────────────────────────────────────
async function getSupportInfoTool(
  args: z.infer<typeof getSupportInfoSchema>
): Promise<ToolExecutionResult> {
  const supportContacts = {
    brand: "ShoeHub Official Customer Care",
    phone: "+91 1800-7463-482 (Toll-Free)",
    email: "support@shoehub.com",
    hours: "Monday to Saturday, 9:00 AM – 8:00 PM IST",
    returnPolicy:
      "ShoeHub offers a 7-day hassle-free return window for unworn sneakers in their original box with tags intact. Refunds for prepaid orders are credited within 3-5 business days.",
    shippingPolicy:
      "Standard shipping is free across India for all orders above ₹2,000. Express delivery takes 2–4 business days depending on location.",
    paymentMethods: "UPI, Credit/Debit Cards, Net Banking, and Cash on Delivery (COD).",
  };

  return {
    data: {
      topic: args.topic,
      ...supportContacts,
    },
    suggestedPrompts: [
      "How do I initiate a return?",
      "Check my order delivery status",
      "Show top running shoes",
    ],
  };
}
