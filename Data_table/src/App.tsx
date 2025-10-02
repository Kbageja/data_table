// App.tsx
import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { OverlayPanel } from 'primereact/overlaypanel';
import { Button } from 'primereact/button';
import 'primereact/resources/themes/lara-light-indigo/theme.css';
import 'primereact/resources/primereact.min.css';
import './App.css';

// TODO: Might not need all fields later, but keeping them for now
interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscriptions: string;
  date_start: number;
  date_end: number;
}

function App() {
  // --- state ---
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [selectedRows, setSelectedRows] = useState<Artwork[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectionMap, setSelectionMap] = useState<Map<number, Set<number>>>(new Map());

  const [bulkNumber, setBulkNumber] = useState<number>(0);
  const op = useRef<OverlayPanel>(null);

  const rowsPerPage = 12;

  useEffect(() => {
    fetchArtworks(currentPage);
  }, [currentPage]);

  // fetch API data
  const fetchArtworks = async (page: number) => {
    setLoading(true);
    try {
      const res = await fetch(`https://api.artic.edu/api/v1/artworks?page=${page}`);
      const data = await res.json();

      const items = data.data.map((item: any) => ({
        id: item.id,
        title: item.title || 'N/A',
        place_of_origin: item.place_of_origin || 'N/A',
        artist_display: item.artist_display || 'N/A',
        inscriptions: item.inscriptions || 'N/A',
        date_start: item.date_start || 0,
        date_end: item.date_end || 0,
      }));

      setArtworks(items);
      setTotalRecords(data.pagination.total);

      // restore selections if user navigates back
      const savedSelections = selectionMap.get(page);
      if (savedSelections) {
        setSelectedRows(items.filter((art:any) => savedSelections.has(art.id)));
      } else {
        setSelectedRows([]);
      }
    } catch (err) {
      console.error("Failed to load artworks, check API response:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectionChange = (e: any) => {
    const selected = e.value as Artwork[];
    setSelectedRows(selected);

    const updatedSelections = new Map(selectionMap);
    const ids = new Set(selected.map((art) => art.id));

    if (ids.size > 0) {
      updatedSelections.set(currentPage, ids);
    } else {
      updatedSelections.delete(currentPage);
    }
    setSelectionMap(updatedSelections);
  };

  const handlePageChange = (e: any) => {
    setCurrentPage(e.page + 1);
  };

  // bulk selection across pages
  const handleBulkSelect = async () => {
    if (bulkNumber <= 0) return;

    let picked: Artwork[] = [];
    let updatedSelections = new Map(selectionMap);

    let page = 1;
    while (picked.length < bulkNumber && page <= Math.ceil(totalRecords / rowsPerPage)) {
      const res = await fetch(`https://api.artic.edu/api/v1/artworks?page=${page}`);
      const data = await res.json();

      const items = data.data.map((item: any) => ({
        id: item.id,
        title: item.title || 'N/A',
        place_of_origin: item.place_of_origin || 'N/A',
        artist_display: item.artist_display || 'N/A',
        inscriptions: item.inscriptions || 'N/A',
        date_start: item.date_start || 0,
        date_end: item.date_end || 0,
      }));

      const needed = bulkNumber - picked.length;
      const chunk = items.slice(0, needed);

      const setForPage = updatedSelections.get(page) || new Set<number>();
      chunk.forEach((art:any) => setForPage.add(art.id));
      updatedSelections.set(page, setForPage);

      picked = [...picked, ...chunk];
      page++;
    }

    setSelectionMap(updatedSelections);

    const currentPageSelections = updatedSelections.get(currentPage);
    if (currentPageSelections) {
      setSelectedRows(artworks.filter((art) => currentPageSelections.has(art.id)));
    }

    op.current?.hide();
  };

  const selectionHeader = (
    <div className="flex items-center gap-2">
      <span>Select</span>
      <Button
        className="modal-button"
        onClick={(e) => op.current?.toggle(e)}
      >
        +
      </Button>
    </div>
  );

  return (
    <div style={{ padding: '2rem' }} className="app-container">
      <h1>Artwork Collection</h1>

      <DataTable
        value={artworks}
        selection={selectedRows}
        onSelectionChange={handleSelectionChange}
        selectionMode="multiple"
        dataKey="id"
        loading={loading}
        paginator
        paginatorClassName="custom-paginator"
        rows={rowsPerPage}
        totalRecords={totalRecords}
        lazy
        first={(currentPage - 1) * rowsPerPage}
        onPage={handlePageChange}
        tableStyle={{ minWidth: '60rem' }}
      >
        <Column selectionMode="multiple" header={selectionHeader} />
        <Column field="title" header="Title" style={{ minWidth: '200px' }} />
        <Column field="place_of_origin" header="Place of Origin" />
        <Column field="artist_display" header="Artist" style={{ minWidth: '200px' }} />
        <Column field="inscriptions" header="Inscriptions" />
        <Column field="date_start" header="Start Date" />
        <Column field="date_end" header="End Date" />
      </DataTable>

      <OverlayPanel ref={op}>
        <div style={{ padding: '1rem' }}>
          <input
            type="number"
            value={bulkNumber}
            onChange={(e) => setBulkNumber(parseInt(e.target.value))}
            placeholder="Enter number of rows"
            className="p-inputtext p-component"
            style={{ marginBottom: '0.5rem', width: '100%' }}
          />
          <Button label="OK" onClick={handleBulkSelect} />
        </div>
      </OverlayPanel>
    </div>
  );
}

export default App;
