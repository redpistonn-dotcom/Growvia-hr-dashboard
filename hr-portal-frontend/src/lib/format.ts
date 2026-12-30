const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatMoney = (amount: number) => rupees.format(amount);

export const formatHours = (hours: number) => `${Number(hours.toFixed(2))} h`;

export const maskAccount = (accountNumber: string) => (accountNumber ? `•••• ${accountNumber.slice(-4)}` : "—");

export function downloadCsv(fileName: string, rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    // A leading = + - @ would run as a formula when the file opens in Excel.
    const text = typeof value === "string" && /^[=+\-@]/.test(value) ? `'${value}` : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  const csv = "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
