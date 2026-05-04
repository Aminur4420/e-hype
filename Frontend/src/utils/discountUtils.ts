import { Product, Discount, DiscountType, Category } from '../types';

export const getProductDiscount = (product: Product, availableDiscounts: Discount[], categories: Category[] = []) => {
  const activeDiscounts = availableDiscounts.filter(d => 
    d.isActive &&
    (!d.rules?.expiryDate || new Date(d.rules?.expiryDate) > new Date())
  );

  // Find all applicable discounts
  const applicableDiscounts = activeDiscounts.filter(d => {
    // 1. All Store discounts
    if (d.target?.type === 'all') return true;
    
    // 2. Product Specific
    if (d.target?.type === 'product' && d.target?.ids?.includes(product.id)) return true;
    
    // 3. Category Specific
    if (d.target?.type === 'category') {
      // Check if product.category (name) matches any selected category ID
      const selectedCategoryNames = categories
        .filter(c => d.target?.ids?.includes(c.id))
        .map(c => c.name);
      
      if (selectedCategoryNames.includes(product.category) || d.target?.ids?.includes(product.category)) {
        return true;
      }
    }
    
    // 4. General Percentage/Fixed/Flash Sale (if no target specified, assume all)
    if (!d.target?.type) {
      if (d.type === DiscountType.PERCENTAGE || d.type === DiscountType.FIXED_AMOUNT || d.type === DiscountType.FLASH_SALE) {
        return true;
      }
    }
    
    return false;
  });

  if (applicableDiscounts.length === 0) return null;

  // Pick the best discount (highest value)
  return applicableDiscounts.sort((a, b) => b.value - a.value)[0];
};

export const getDiscountedPrice = (product: Product, discount: Discount | null) => {
  if (!discount) return product.price;
  
  if (discount.type === DiscountType.FIXED_AMOUNT) {
    return Math.max(0, product.price - discount.value);
  }
  
  // Default to percentage for most types
  return product.price * (1 - discount.value / 100);
};

export const formatDiscountLabel = (discount: Discount | null) => {
  if (!discount) return '';
  
  if (discount.type === DiscountType.FLASH_SALE) {
    return `FLASH SALE: ${discount.value}% OFF`;
  }

  if (discount.type === DiscountType.BOGO) {
    return 'BUY 1 GET 1';
  }

  if (discount.type === DiscountType.FREE_SHIPPING) {
    return 'FREE SHIPPING';
  }
  
  if (discount.type === DiscountType.FIXED_AMOUNT) {
    return `$${discount.value} OFF`;
  }
  
  return `${discount.value}% OFF`;
};
