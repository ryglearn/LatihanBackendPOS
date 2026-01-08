export const generateAutoCode = (lastCode, prefix, digits) => {
  if (!lastCode) return `${prefix}-${"1".padStart(digits, "0")}`;

  const numberCode = parseInt(lastCode.slice(prefix.length + 1), 10);
  const nextCode = numberCode + 1;
  return `${prefix}-${String(nextCode).padStart(digits, "0")}`;
};
