import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Clears the session and sends the user back to the login page.
export function logout(navigate) {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  navigate("/login");
}

// Exports an array of table rows to a downloadable PDF file.
// columns: array of column header strings
// rows: array of arrays (each inner array = one row's cell values)
export function exportRecordsToPDF({ title, columns, rows, fileName }) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 25);

  autoTable(doc, {
    startY: 30,
    head: [columns],
    body: rows,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [90, 70, 190] },
  });

  doc.save(fileName);
}
