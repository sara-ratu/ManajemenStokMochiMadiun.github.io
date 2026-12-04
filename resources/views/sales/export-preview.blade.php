<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Preview CSV | Mochi Madiun</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="sales-report-print-page">
    @php($startDate = $filters['start_date'] ?? null)
    @php($endDate = $filters['end_date'] ?? null)

    <main class="sales-report-print">
        <header class="sales-report-print-header">
            <div>
                <div class="sales-report-brand">
                    <img src="{{ asset('images/logo-mochi-madiun.png') }}" alt="">
                    <div>
                        <p class="products-eyebrow">MOCHI MADIUN</p>
                        <h1>Preview Ekspor CSV</h1>
                    </div>
                </div>
                <dl class="sales-report-meta">
                    <div>
                        <dt>Periode laporan</dt>
                        <dd>
                            @if ($startDate && $endDate)
                                {{ \Illuminate\Support\Carbon::parse($startDate)->locale('id')->translatedFormat('d F Y') }}
                                &ndash; {{ \Illuminate\Support\Carbon::parse($endDate)->locale('id')->translatedFormat('d F Y') }}
                            @else
                                Semua periode
                            @endif
                        </dd>
                    </div>
                </dl>
            </div>
            <div class="sales-report-print-actions">
                <a href="{{ route('sales.export', array_filter($filters)) }}"
                   style="display:inline-block;padding:12px 18px;border-radius:10px;background:#fb5b7e;color:#fff;font-weight:700;text-decoration:none;">Unduh CSV</a>
                <a href="{{ route('sales.index', array_filter($filters)) }}"
                   style="display:inline-block;padding:12px 18px;color:#a8405c;font-weight:700;text-decoration:none;">Kembali</a>
            </div>
        </header>

        <section class="sales-report-print-summary" aria-label="Ringkasan laporan">
            <div><span>Transaksi selesai</span><strong>{{ number_format($sales->count(), 0, ',', '.') }}</strong></div>
            <div><span>Total penjualan</span><strong>Rp{{ number_format((int) $sales->sum('total'), 0, ',', '.') }}</strong></div>
        </section>

        <style>
    .csv-name { margin: 24px 0 8px; font-weight: 700; color: #a8405c; }
    .csv-wrap { overflow: auto; max-height: 460px; border: 1px solid #d9c3ca; }
    .csv-sheet { width: 100%; border-collapse: collapse; font-family: Calibri, Arial, sans-serif; font-size: 14px; background: #fff; white-space: nowrap; }
    .csv-sheet th, .csv-sheet td { border: 1px solid #e3d3d8; padding: 5px 10px; text-align: left; }
    .csv-sheet thead th, .csv-sheet tbody th { background: #fdf0f3; color: #7a5b64; font-weight: 600; text-align: center; }
    .csv-sheet tbody th { width: 40px; }
    .csv-sheet .num { text-align: right; }
</style>

<p class="csv-name">laporan-penjualan.csv</p>

<div class="csv-wrap">
    <table class="csv-sheet">
        <thead>
            <tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th></tr>
        </thead>
        <tbody>
            <tr>
                <th>1</th>
                <td>No. Pesanan</td>
                <td>Tanggal &amp; Waktu</td>
                <td>Nama Kasir</td>
                <td>Total Penjualan (Rp)</td>
            </tr>
            @foreach ($sales as $sale)
                <tr>
                    <th>{{ $loop->iteration + 1 }}</th>
                    <td>#{{ $sale->id_pesanan }}</td>
                    <td>{{ \Illuminate\Support\Carbon::parse($sale->tanggal)->format('d/m/Y H:i') }}</td>
                    <td>{{ $sale->nama_kasir ?: 'Pengguna #'.$sale->ms_user_id_user }}</td>
                    <td class="num">{{ (int) $sale->total }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>

@if ($sales->isEmpty())
    <p>Tidak ada transaksi pada rentang tanggal ini. File CSV hanya akan berisi judul kolom.</p>
@endif
    </main>
</body>
</html>