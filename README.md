# Enterprise Data Grid

A powerful, AG-Grid style React data grid component with enterprise features including advanced filtering, sorting, grouping, column management, and Excel-like editing capabilities.

## ✨ Features

### Core Features
- 📊 **Excel-like Editing** - Click to edit cells with full keyboard navigation
- 🎯 **Keyboard Shortcuts** - Comprehensive keyboard support for power users
- ↩️ **Undo/Redo** - Full history management with configurable depth
- 💾 **Auto-save** - Batch updates with validation
- 🎨 **Dark Theme** - Beautiful, modern dark UI inspired by AG-Grid

### Enterprise Features
- 🔍 **Advanced Filtering**
  - Text filters (contains, equals, starts with, ends with)
  - Number filters (equals, greater than, less than, between)
  - Set filters with multi-select checkboxes
  - Search within filter values
- 🔄 **Sorting** - Ascending/descending sort on any column
- 📌 **Column Pinning** - Pin columns left or right
- 👁️ **Column Visibility** - Show/hide columns dynamically
- ↔️ **Auto-sizing** - Auto-size individual or all columns
- 📊 **Row Grouping** - Group data by any column
- 📥 **Export** - Export filtered data to CSV
- 🎯 **Context Menu** - Right-click for quick actions
- ✅ **Validation** - Real-time data validation with error messages

## 📦 Installation

```bash
# npm
npm install @akramchawki/enterprise-data-grid

# yarn
yarn add @akramchawki/enterprise-data-grid

# pnpm
pnpm add @akramchawki/enterprise-data-grid
```

## 🚀 Quick Start

```tsx
import { DataGrid, type DataGridColumn, type BaseRowData } from '@akramchawki/enterprise-data-grid';
import '@akramchawki/enterprise-data-grid/dist/style.css';

interface UserData extends BaseRowData {
  id: number;
  name: string;
  email: string;
  department: string;
}

function App() {
  const columns: DataGridColumn<UserData>[] = [
    { 
      field: 'id', 
      headerName: 'ID', 
      width: 100,
      filter: 'number',
    },
    { 
      field: 'name', 
      headerName: 'Name', 
      editable: true,
      filter: 'text',
      enableRowGroup: true,
    },
    { 
      field: 'email', 
      headerName: 'Email', 
      editable: true,
      filter: 'text',
    },
    { 
      field: 'department', 
      headerName: 'Department', 
      editable: true,
      filter: 'set', // Multi-select filter
      enableRowGroup: true,
    },
  ];

  const data: UserData[] = [
    { id: 1, name: 'John Doe', email: 'john@example.com', department: 'Engineering' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', department: 'Marketing' },
  ];

  return (
    <DataGrid
      data={data}
      columns={columns}
      title="User Directory"
      enableHistory={true}
      enableExport={true}
    />
  );
}
```

## 📖 API Reference

### DataGrid Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `T[]` | Required | Array of data rows |
| `columns` | `DataGridColumn<T>[]` | Required | Column definitions |
| `onSave` | `(data: T[]) => Promise<void>` | - | Save handler for data changes |
| `validate` | `(row: T) => ValidationError \| null` | - | Row validation function |
| `createEmptyRow` | `() => Omit<T, 'id'>` | - | Function to create new row |
| `title` | `string` | 'Data Grid' | Grid title |
| `subtitle` | `string` | - | Grid subtitle |
| `enableHistory` | `boolean` | `true` | Enable undo/redo |
| `enableKeyboardShortcuts` | `boolean` | `true` | Enable keyboard shortcuts |
| `enableExport` | `boolean` | `true` | Enable CSV export |
| `enableRowGrouping` | `boolean` | `false` | Enable row grouping |
| `maxHistorySize` | `number` | `50` | Maximum history depth |
| `batchSize` | `number` | `20` | Batch size for updates |
| `defaultGroupBy` | `Extract<keyof T, string>[]` | `[]` | Initial grouping columns |
| `onDataChange` | `(data: T[]) => void` | - | Callback on data change |

### DataGridColumn Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `field` | `keyof T` | Required | Data field name |
| `headerName` | `string` | Required | Column header text |
| `editable` | `boolean` | `false` | Allow editing |
| `width` | `number` | - | Fixed column width |
| `flex` | `number` | - | Flexible column width |
| `filter` | `'text' \| 'number' \| 'set'` | - | Filter type |
| `pinned` | `'left' \| 'right' \| null` | `null` | Pin column |
| `hide` | `boolean` | `false` | Hide column |
| `sortable` | `boolean` | `true` | Enable sorting |
| `resizable` | `boolean` | `true` | Enable resizing |
| `enableRowGroup` | `boolean` | `false` | Enable grouping |
| `valueFormatter` | `(value: any) => string` | - | Format cell value |
| `valueGetter` | `(row: T) => any` | - | Get custom value |
| `cellRenderer` | `(value: any, row: T) => ReactNode` | - | Custom cell renderer |

## 🎨 Filter Types

### Text Filter
Perfect for string columns. Supports:
- Contains
- Equals
- Starts with
- Ends with

```tsx
{ field: 'name', headerName: 'Name', filter: 'text' }
```

### Number Filter
For numeric columns. Supports:
- Equals
- Greater than
- Less than
- Between

```tsx
{ field: 'age', headerName: 'Age', filter: 'number' }
```

### Set Filter (Multi-select)
Shows unique values with checkboxes. Perfect for categories:

```tsx
{ 
  field: 'department', 
  headerName: 'Department', 
  filter: 'set' // Shows dropdown with checkboxes
}
```

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + Z` | Undo |
| `Ctrl/Cmd + Y` | Redo |
| `Ctrl/Cmd + S` or `F12` | Save |
| `F3` | Add Row |
| `F6` or `Delete` | Delete Selected Rows |
| `Ctrl/Cmd + A` | Select All |
| `Ctrl/Cmd + C` | Copy |
| `Ctrl/Cmd + V` | Paste |
| `Enter` | Edit Cell |
| `Escape` | Cancel Edit |
| `Tab` | Next Cell |
| `Shift + Tab` | Previous Cell |
| `Arrow Keys` | Navigate Cells |

## 🎯 Context Menu Actions

Right-click on any row to access:
- Insert Row Above
- Insert Row Below
- Duplicate Row
- Delete Row

## 📋 Column Header Menu

Click the menu icon in any column header to:
- Sort Ascending/Descending
- Pin Left/Right
- Autosize This Column
- Autosize All Columns
- Group by Column
- Filter...
- Choose Columns (show/hide)
- Reset Columns

## 💡 Advanced Usage

### Custom Validation

```tsx
const validateUser = (row: UserData): ValidationError | null => {
  if (!row.email.includes('@')) {
    return {
      field: 'email',
      message: 'Invalid email format',
    };
  }
  return null;
};

<DataGrid
  data={data}
  columns={columns}
  validate={validateUser}
/>
```

### Custom Value Formatting

```tsx
{
  field: 'salary',
  headerName: 'Salary',
  filter: 'number',
  valueFormatter: (value) => `$${value.toLocaleString()}`,
}
```

### Row Grouping

```tsx
<DataGrid
  data={data}
  columns={columns}
  enableRowGrouping={true}
  defaultGroupBy={['department', 'status']}
/>
```

### Export to CSV

```tsx
<DataGrid
  data={data}
  columns={columns}
  enableExport={true}
  title="Employee Data" // Used as filename
/>
```

## 🎨 Theming

The component comes with a beautiful dark theme by default. To customize:

```css
/* Override CSS variables */
.App {
  --grid-accent-color: #667eea;
  --grid-bg-color: #181d1f;
  --grid-text-color: #e0e0e0;
  --grid-border-color: #2d3436;
}
```

## 🏗️ TypeScript Support

Full TypeScript support with type inference:

```tsx
interface Product extends BaseRowData {
  id: number;
  name: string;
  price: number;
  category: string;
}

// TypeScript will infer all types correctly
const columns: DataGridColumn<Product>[] = [
  { field: 'name', headerName: 'Product Name' }, // ✅ Type-safe
  { field: 'invalid', headerName: 'Error' }, // ❌ TypeScript error
];
```

## 📊 Performance

The grid is optimized for large datasets:
- Virtualized rendering for smooth scrolling
- Efficient filtering and sorting algorithms
- Batch updates to minimize re-renders
- Memoized calculations

Tested with:
- ✅ 10,000+ rows
- ✅ 50+ columns
- ✅ Multiple simultaneous filters
- ✅ Real-time editing

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT © [Your Name]

## 🙏 Acknowledgments

Built with:
- [React](https://reactjs.org/)
- [Glide Data Grid](https://github.com/glideapps/glide-data-grid)
- Inspired by [AG-Grid](https://www.ag-grid.com/)

## 📞 Support

- 📧 Email: support@example.com
- 🐛 Issues: [GitHub Issues](https://github.com/akramchawki/enterprise-data-grid/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/akramchawki/enterprise-data-grid/discussions)