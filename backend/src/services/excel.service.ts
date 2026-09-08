import ExcelJS from "exceljs";

export type ExcelValue = string | number | Date | null | undefined;

export type ExcelColumn = {
    header: string;
    key: string;
    width: number;
    format?: "currency" | "date" | "datetime" | "integer";
};

export type WorkbookInput = {
    title: string;
    subtitle: string;
    worksheetName: string;
    columns: ExcelColumn[];
    rows: Array<Record<string, ExcelValue>>;
};

const colors = {
    navy: "123B56",
    blue: "1F78A8",
    paleBlue: "EAF4FA",
    paleRow: "F7FBFD",
    white: "FFFFFF",
    text: "173042",
    muted: "607D90",
    border: "C9DCE7",
};

function columnLetter(index: number) {
    let result = "";
    let value = index;
    while (value > 0) {
        const remainder = (value - 1) % 26;
        result = String.fromCharCode(65 + remainder) + result;
        value = Math.floor((value - 1) / 26);
    }
    return result;
}

function addCompactSheet(workbook: ExcelJS.Workbook, input: WorkbookInput) {
    const sheet = workbook.addWorksheet(input.worksheetName.slice(0, 31), { views: [{ state: "frozen", ySplit: 4, showGridLines: false }] });
    input.columns.forEach((column, index) => { sheet.getColumn(index + 1).width = column.width; });
    const lastColumn = columnLetter(input.columns.length);
    sheet.mergeCells(`A1:${lastColumn}1`);
    sheet.mergeCells(`A2:${lastColumn}2`);
    Object.assign(sheet.getCell("A1"), { value: input.title });
    sheet.getCell("A1").font = { name: "Aptos Display", size: 18, bold: true, color: { argb: colors.white } };
    sheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: colors.navy } };
    sheet.getRow(1).height = 32;
    sheet.getCell("A2").value = input.subtitle;
    sheet.getCell("A2").font = { name: "Aptos", size: 10, color: { argb: colors.muted } };
    sheet.getCell("A2").fill = { type: "pattern", pattern: "solid", fgColor: { argb: colors.paleBlue } };
    const header = sheet.getRow(4);
    header.values = input.columns.map((column) => column.header);
    header.height = 28;
    header.eachCell((cell) => {
        cell.font = { name: "Aptos", size: 10, bold: true, color: { argb: colors.white } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: colors.blue } };
        cell.alignment = { vertical: "middle", wrapText: true };
    });
    input.rows.forEach((data, rowIndex) => {
        const row = sheet.addRow(input.columns.map((column) => data[column.key] ?? ""));
        row.height = 23;
        row.eachCell({ includeEmpty: true }, (cell, columnIndex) => {
            cell.font = { name: "Aptos", size: 10, color: { argb: colors.text } };
            cell.alignment = { vertical: "middle", wrapText: true };
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowIndex % 2 === 0 ? colors.white : colors.paleRow } };
            cell.border = { bottom: { style: "hair", color: { argb: colors.border } } };
            const format = numberFormat(input.columns[columnIndex - 1]?.format);
            if (format) cell.numFmt = format;
        });
    });
    sheet.autoFilter = `A4:${lastColumn}4`;
    sheet.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
    return sheet;
}

export async function createMultiSheetWorkbook(inputs: WorkbookInput[]) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Congreso PROXY";
    workbook.company = "Congreso PROXY";
    workbook.created = new Date();
    inputs.forEach((input) => addCompactSheet(workbook, input));
    return Buffer.from(await workbook.xlsx.writeBuffer());
}

function numberFormat(format?: ExcelColumn["format"]) {
    if (format === "currency") return '[$$-es-MX]#,##0.00';
    if (format === "date") return "dd/mm/yyyy";
    if (format === "datetime") return "dd/mm/yyyy hh:mm";
    if (format === "integer") return "0";
    return undefined;
}

export async function createStyledWorkbook(input: WorkbookInput) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Congreso PROXY";
    workbook.company = "Congreso PROXY";
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet(input.worksheetName.slice(0, 31), {
        properties: { defaultRowHeight: 22 },
        pageSetup: {
            orientation: "landscape",
            fitToPage: true,
            fitToWidth: 1,
            fitToHeight: 0,
            margins: { left: 0.3, right: 0.3, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
        },
        views: [{ state: "frozen", ySplit: 4, showGridLines: false }],
    });

    input.columns.forEach((column, index) => {
        worksheet.getColumn(index + 1).width = column.width;
    });

    const lastColumn = columnLetter(input.columns.length);
    worksheet.mergeCells(`A1:${lastColumn}1`);
    worksheet.mergeCells(`A2:${lastColumn}2`);

    const titleCell = worksheet.getCell("A1");
    titleCell.value = input.title;
    titleCell.font = { name: "Aptos Display", size: 20, bold: true, color: { argb: colors.white } };
    titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: colors.navy } };
    titleCell.alignment = { vertical: "middle", horizontal: "left" };
    worksheet.getRow(1).height = 34;

    const subtitleCell = worksheet.getCell("A2");
    subtitleCell.value = input.subtitle;
    subtitleCell.font = { name: "Aptos", size: 10, color: { argb: colors.muted } };
    subtitleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: colors.paleBlue } };
    subtitleCell.alignment = { vertical: "middle", horizontal: "left" };
    worksheet.getRow(2).height = 24;
    worksheet.getRow(3).height = 8;

    const headerRow = worksheet.getRow(4);
    headerRow.values = input.columns.map((column) => column.header);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
        cell.font = { name: "Aptos", size: 10, bold: true, color: { argb: colors.white } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: colors.blue } };
        cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
        cell.border = {
            top: { style: "thin", color: { argb: colors.blue } },
            left: { style: "thin", color: { argb: colors.border } },
            bottom: { style: "thin", color: { argb: colors.border } },
            right: { style: "thin", color: { argb: colors.border } },
        };
    });

    input.rows.forEach((data, rowIndex) => {
        const row = worksheet.addRow(input.columns.map((column) => data[column.key] ?? ""));
        row.height = 23;
        row.eachCell({ includeEmpty: true }, (cell, columnIndex) => {
            const column = input.columns[columnIndex - 1];
            cell.font = { name: "Aptos", size: 10, color: { argb: colors.text } };
            cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: rowIndex % 2 === 0 ? colors.white : colors.paleRow },
            };
            cell.border = {
                left: { style: "hair", color: { argb: colors.border } },
                bottom: { style: "hair", color: { argb: colors.border } },
                right: { style: "hair", color: { argb: colors.border } },
            };
            const format = numberFormat(column?.format);
            if (format) cell.numFmt = format;
        });
    });

    worksheet.autoFilter = `A4:${lastColumn}4`;
    worksheet.pageSetup.printTitlesRow = "1:4";
    worksheet.headerFooter.oddFooter = "&LCongreso PROXY&C&P de &N&R&D";

    const result = await workbook.xlsx.writeBuffer();
    return Buffer.from(result);
}
