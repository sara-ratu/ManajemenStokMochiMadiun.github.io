<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Services\SaleProcessor;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\View\View;

class SalesController extends Controller
{
    public function index(Request $request): View
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'start_date' => ['nullable', 'required_with:end_date', 'date'],
            'end_date' => ['nullable', 'required_with:start_date', 'date', 'after_or_equal:start_date'],
        ]);

        $today = now('Asia/Jakarta')->toDateString();
        $defaultDate = $request->user()->can('cashier') ? null : $today;
        $startDate = $filters['start_date'] ?? $defaultDate;
        $endDate = $filters['end_date'] ?? $defaultDate;

        // Kalau tanggal belum dipilih, tampilkan penjualan hari ini
if (! $startDate && ! $endDate) {
    $startDate = $endDate = now('Asia/Jakarta')->toDateString();
}

        $products = Product::query()
            ->with('category')
            ->when($filters['q'] ?? null, function ($query, string $search): void {
                $query->where(function ($query) use ($search): void {
                    $query->where('nama_produk', 'like', '%'.$search.'%')
                        ->orWhereHas('category', function ($query) use ($search): void {
                            $query->where('nama_kategori', 'like', '%'.$search.'%');
                        });
                });
            })
            ->orderBy('nama_produk')
            ->get();

        $filteredSales = DB::table('tr_pesanan')
            ->where('status', 'Selesai')
            ->when($startDate, fn ($query) => $query->whereDate('tanggal', '>=', $startDate))
            ->when($endDate, fn ($query) => $query->whereDate('tanggal', '<=', $endDate));

        $sales = DB::table('tr_pesanan as sale')
            ->where('sale.status', 'Selesai')
            ->when($startDate, fn ($query) => $query->whereDate('sale.tanggal', '>=', $startDate))
            ->when($endDate, fn ($query) => $query->whereDate('sale.tanggal', '<=', $endDate))
            ->leftJoin('ms_user as user', 'user.id_user', '=', 'sale.ms_user_id_user')
            ->select([
                'sale.id_pesanan',
                'sale.tanggal',
                'sale.total',
                'sale.status',
                'sale.ms_user_id_user',
                'user.nama_lengkap as nama_kasir',
            ])
            ->orderByDesc('sale.tanggal')
            ->orderByDesc('sale.id_pesanan')
            ->paginate(10, ['*'], 'riwayat')
            ->withQueryString();

        return view('sales.index', [
            'products' => $products,
            'sales' => $sales,
            'search' => $filters['q'] ?? '',
            'today' => $today,
            'startDate' => $startDate,
            'endDate' => $endDate,
            'productCount' => Product::query()->count(),
            'salesCount' => (clone $filteredSales)->count(),
            'salesTotal' => (int) $filteredSales->sum('total'),
        ]);
    }

    public function store(Request $request, SaleProcessor $saleProcessor): RedirectResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id_produk' => ['required', 'integer', 'distinct'],
            'items.*.jumlah' => ['required', 'integer', 'min:1', 'max:2147483647'],
            'metode' => ['required', 'in:Tunai,QRIS'],
            'jumlah_bayar' => ['required', 'integer', 'min:0', 'max:2147483647'],
        ], [
            'items.required' => 'Tambahkan setidaknya satu produk ke keranjang.',
            'items.min' => 'Tambahkan setidaknya satu produk ke keranjang.',
            'items.*.id_produk.required' => 'Produk keranjang tidak valid.',
            'items.*.id_produk.distinct' => 'Produk yang sama tidak boleh muncul dua kali di keranjang.',
            'items.*.jumlah.required' => 'Jumlah produk wajib diisi.',
            'items.*.jumlah.min' => 'Jumlah produk minimal 1.',
            'metode.required' => 'Pilih metode pembayaran.',
            'metode.in' => 'Metode pembayaran yang dipilih tidak valid.',
            'jumlah_bayar.required' => 'Masukkan jumlah pembayaran.',
            'jumlah_bayar.integer' => 'Jumlah pembayaran harus berupa bilangan bulat.',
        ]);

        $saleId = $saleProcessor->complete(
            $data['items'],
            $data['metode'],
            (int) $data['jumlah_bayar'],
            $request->user()->getAuthIdentifier(),
        );

        return redirect()->route('sales.show', $saleId)->with('status', 'Transaksi berhasil disimpan.');
    }

    public function show(int $sale): View
    {
        $order = DB::table('tr_pesanan as sale')
            ->leftJoin('ms_user as user', 'user.id_user', '=', 'sale.ms_user_id_user')
            ->where('sale.id_pesanan', $sale)
            ->where('sale.status', 'Selesai')
            ->select([
                'sale.id_pesanan',
                'sale.tanggal',
                'sale.total',
                'sale.status',
                'sale.ms_user_id_user',
                'user.nama_lengkap as nama_kasir',
            ])
            ->first();

        abort_if($order === null, 404);

        $details = DB::table('tr_detail_pesanan as detail')
            ->leftJoin('ms_produk as product', 'product.id_produk', '=', 'detail.id_produk')
            ->where('detail.id_pesanan', (string) $sale)
            ->select([
                'detail.id_detail',
                'detail.id_produk',
                'detail.jumlah',
                'detail.harga',
                'detail.sub_total',
                'product.nama_produk',
            ])
            ->orderBy('detail.id_detail')
            ->get();

        $payment = DB::table('tr_pembayaran')
            ->where('id_pesanan', (string) $sale)
            ->orderByDesc('id_pembayaran')
            ->first();

        return view('sales.show', compact('order', 'details', 'payment'));
    }

    public function printReport(Request $request): View
    {
        $filters = $request->validate([
            'start_date' => ['nullable', 'required_with:end_date', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'required_with:start_date', 'date_format:Y-m-d', 'after_or_equal:start_date'],
        ]);
        $sales = $this->completedSalesQuery($filters)
            ->leftJoin('ms_user as user', 'user.id_user', '=', 'tr_pesanan.ms_user_id_user')
            ->select([
                'tr_pesanan.id_pesanan',
                'tr_pesanan.tanggal',
                'tr_pesanan.total',
                'tr_pesanan.ms_user_id_user',
                'user.nama_lengkap as nama_kasir',
            ])
            ->orderBy('tr_pesanan.tanggal')
            ->orderBy('tr_pesanan.id_pesanan')
            ->get();

        return view('sales.print', [
            'sales' => $sales,
            'startDate' => $filters['start_date'] ?? null,
            'endDate' => $filters['end_date'] ?? null,
            'salesCount' => $sales->count(),
            'salesTotal' => (int) $sales->sum('total'),
        ]);
    }

    public function exportReport(Request $request): Response|View
    {
        $filters = $request->validate([
            'start_date' => ['nullable', 'required_with:end_date', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'required_with:start_date', 'date_format:Y-m-d', 'after_or_equal:start_date'],
        ]);
        $sales = $this->completedSalesQuery($filters)
            ->leftJoin('ms_user as user', 'user.id_user', '=', 'tr_pesanan.ms_user_id_user')
            ->select([
                'tr_pesanan.id_pesanan',
                'tr_pesanan.tanggal',
                'tr_pesanan.total',
                'tr_pesanan.ms_user_id_user',
                'user.nama_lengkap as nama_kasir',
            ])
            ->orderBy('tr_pesanan.tanggal')
            ->orderBy('tr_pesanan.id_pesanan')
            ->get();

                if ($request->boolean('preview')) {
            return view('sales.export-preview', [
                'sales' => $sales,
                'filters' => $filters,
            ]);
        }

        $csv = fopen('php://temp', 'r+');
        if ($csv === false) {
            throw new \RuntimeException('Tidak dapat menyiapkan file ekspor laporan penjualan.');
        }

        $safeCsvText = static fn (string $value): string => preg_match('/^[\s]*[=+\-@]/u', $value) === 1
            ? "'".$value
            : $value;
        $writeCsvRow = static function ($stream, array $row): void {
            fputcsv($stream, $row, ';', '"', '', "\r\n");
        };
        $writeCsvRow($csv, ['No. Pesanan', 'Tanggal & Waktu', 'Nama Kasir', 'Total Penjualan (Rp)']);
        foreach ($sales as $sale) {
            $writeCsvRow($csv, [
                '#'.$sale->id_pesanan,
                \Illuminate\Support\Carbon::parse($sale->tanggal)->format('d/m/Y H:i'),
                $safeCsvText((string) ($sale->nama_kasir ?: 'Pengguna #'.$sale->ms_user_id_user)),
                (int) $sale->total,
            ]);
        }
        rewind($csv);
        $content = stream_get_contents($csv);
        fclose($csv);

        if ($content === false) {
            throw new \RuntimeException('Tidak dapat membaca file ekspor laporan penjualan.');
        }

        return response("\xEF\xBB\xBF".$content, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="laporan-penjualan.csv"',
        ]);
    }

    private function completedSalesQuery(array $filters)
    {
        return DB::table('tr_pesanan')
            ->where('tr_pesanan.status', 'Selesai')
            ->when($filters['start_date'] ?? null, fn ($query, string $date) => $query->whereDate('tr_pesanan.tanggal', '>=', $date))
            ->when($filters['end_date'] ?? null, fn ($query, string $date) => $query->whereDate('tr_pesanan.tanggal', '<=', $date));
    }
}
