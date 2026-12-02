export const USD_TO_INR_RATE = 93;

export const convertUsdToInr = (amountUsd) => {
  const num = Number(amountUsd);
  return Number.isFinite(num) ? num * USD_TO_INR_RATE : 0;
};

export const formatInr = (amountUsd) => {
  const inr = convertUsdToInr(amountUsd);
  return `₹${inr.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
