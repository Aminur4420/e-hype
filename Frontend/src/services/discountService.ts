import { CartItem, Discount, DiscountType, AppliedDiscount, CartTotals, UserProfile } from '../types';

export const calculateCartTotals = (
  cart: CartItem[],
  availableDiscounts: Discount[],
  couponCode?: string,
  user?: UserProfile | null
): CartTotals => {
  let subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  let currentTotal = subtotal;
  const appliedDiscounts: AppliedDiscount[] = [];
  let shipping = subtotal > 0 ? 50 : 0; // Default shipping

  const isExpired = (discount: Discount) => {
    if (!discount.rules?.expiryDate) return false;
    try {
      return new Date(discount.rules.expiryDate) < new Date();
    } catch (e) {
      return false;
    }
  };

  const getMinPurchase = (discount: Discount) => {
    return discount.rules?.minPurchase || 0;
  };

  // 1. Product-specific discount
  cart.forEach(item => {
    const discount = availableDiscounts.find(d => 
      d.type === DiscountType.PRODUCT_SPECIFIC && 
      d.target?.type === 'product' && 
      d.target?.ids?.includes(item.id) && 
      d.isActive &&
      !isExpired(d)
    );
    if (discount) {
      const amount = (item.price * discount.value / 100) * item.quantity;
      appliedDiscounts.push({
        type: DiscountType.PRODUCT_SPECIFIC,
        amount,
        description: `${discount.description} for ${item.name}`
      });
      currentTotal -= amount;
    }
  });

  // 2. Category discount
  cart.forEach(item => {
    const discount = availableDiscounts.find(d => 
      d.type === DiscountType.CATEGORY && 
      d.target?.type === 'category' && 
      d.target?.ids?.includes(item.category) && 
      d.isActive &&
      !isExpired(d)
    );
    if (discount) {
      const amount = (item.price * discount.value / 100) * item.quantity;
      appliedDiscounts.push({
        type: DiscountType.CATEGORY,
        amount,
        description: `${discount.description} for ${item.category}`
      });
      currentTotal -= amount;
    }
  });

  // 3. Percentage discount (General)
  const percentageDiscount = availableDiscounts.find(d => 
    d.type === DiscountType.PERCENTAGE && 
    d.isActive &&
    !isExpired(d)
  );
  if (percentageDiscount) {
    const amount = currentTotal * percentageDiscount.value / 100;
    appliedDiscounts.push({
      type: DiscountType.PERCENTAGE,
      amount,
      description: percentageDiscount.description
    });
    currentTotal -= amount;
  }

  // 4. Fixed amount discount
  const fixedDiscount = availableDiscounts.find(d => 
    d.type === DiscountType.FIXED_AMOUNT && 
    d.isActive &&
    !isExpired(d)
  );
  if (fixedDiscount) {
    const amount = Math.min(fixedDiscount.value, currentTotal);
    appliedDiscounts.push({
      type: DiscountType.FIXED_AMOUNT,
      amount,
      description: fixedDiscount.description
    });
    currentTotal -= amount;
  }

  // 5. Coupon / promo code
  if (couponCode) {
    const coupon = availableDiscounts.find(d => 
      d.type === DiscountType.COUPON && 
      d.code === couponCode && 
      d.isActive &&
      !isExpired(d)
    );
    if (coupon) {
      const amount = currentTotal * coupon.value / 100;
      appliedDiscounts.push({
        type: DiscountType.COUPON,
        amount,
        description: `Coupon: ${coupon.code} (${coupon.description})`
      });
      currentTotal -= amount;
    }
  }

  // 6. Cart-based discount (e.g., over $500)
  const cartBased = availableDiscounts.find(d => 
    d.type === DiscountType.CART_BASED && 
    d.isActive && 
    currentTotal >= getMinPurchase(d) &&
    !isExpired(d)
  );
  if (cartBased) {
    const amount = cartBased.value > 100 ? cartBased.value : (currentTotal * cartBased.value / 100);
    appliedDiscounts.push({
      type: DiscountType.CART_BASED,
      amount,
      description: cartBased.description
    });
    currentTotal -= amount;
  }

  // 7. Bundle discount
  const bundleDiscount = availableDiscounts.find(d => 
    d.type === DiscountType.BUNDLE && 
    d.isActive &&
    !isExpired(d)
  );
  if (bundleDiscount && bundleDiscount.target?.type === 'product' && bundleDiscount.target?.ids) {
    const hasAllProducts = bundleDiscount.target.ids.every(pid => cart.some(item => item.id === pid));
    if (hasAllProducts) {
      const amount = currentTotal * bundleDiscount.value / 100;
      appliedDiscounts.push({
        type: DiscountType.BUNDLE,
        amount,
        description: bundleDiscount.description
      });
      currentTotal -= amount;
    }
  }

  // 8. Buy 1 Get 1 (BOGO)
  cart.forEach(item => {
    const bogo = availableDiscounts.find(d => 
      d.type === DiscountType.BOGO && 
      d.target?.type === 'product' && 
      d.target?.ids?.includes(item.id) && 
      d.isActive &&
      !isExpired(d)
    );
    if (bogo && item.quantity >= 2) {
      const freeItems = Math.floor(item.quantity / 2);
      const amount = item.price * freeItems;
      appliedDiscounts.push({
        type: DiscountType.BOGO,
        amount,
        description: `BOGO for ${item.name}`
      });
      currentTotal -= amount;
    }
  });

  // 9. Free shipping offer
  const freeShipping = availableDiscounts.find(d => 
    d.type === DiscountType.FREE_SHIPPING && 
    d.isActive && 
    currentTotal >= getMinPurchase(d) &&
    !isExpired(d)
  );
  if (freeShipping) {
    appliedDiscounts.push({
      type: DiscountType.FREE_SHIPPING,
      amount: shipping,
      description: freeShipping.description
    });
    shipping = 0;
  }

  // 10. Flash sale (time-limited)
  const flashSale = availableDiscounts.find(d => 
    d.type === DiscountType.FLASH_SALE && 
    d.isActive &&
    !isExpired(d)
  );
  if (flashSale) {
    const amount = currentTotal * flashSale.value / 100;
    appliedDiscounts.push({
      type: DiscountType.FLASH_SALE,
      amount,
      description: flashSale.description
    });
    currentTotal -= amount;
  }

  // 11. User-based discount (e.g., for VIP users)
  if (user) {
    const userDiscount = availableDiscounts.find(d => 
      d.type === DiscountType.USER_BASED && 
      d.isActive &&
      !isExpired(d)
    );
    if (userDiscount) {
      const amount = currentTotal * userDiscount.value / 100;
      appliedDiscounts.push({
        type: DiscountType.USER_BASED,
        amount,
        description: `User Reward: ${userDiscount.description}`
      });
      currentTotal -= amount;
    }
  }

  const totalDiscount = appliedDiscounts.reduce((sum, d) => sum + d.amount, 0);
  const total = Math.max(0, currentTotal + shipping);

  return {
    subtotal,
    discounts: appliedDiscounts,
    totalDiscount,
    shipping,
    total
  };
};
