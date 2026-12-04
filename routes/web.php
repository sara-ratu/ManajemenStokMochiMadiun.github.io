<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\CustomerOrderController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\HistoryController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SalesController;
use App\Http\Controllers\ShiftChangeRequestController;
use App\Http\Controllers\StockController;
use Illuminate\Support\Facades\Route;

Route::get('/', [LoginController::class, 'create'])->name('home');
Route::get('/login', [LoginController::class, 'create'])->name('login');
Route::post('/login', [LoginController::class, 'store'])->name('login.store');
Route::post('/logout', [LoginController::class, 'destroy'])->name('logout');

Route::get('/pesan', [CustomerOrderController::class, 'create'])->name('customer-orders.create');
Route::post('/pesan', [CustomerOrderController::class, 'store'])->name('customer-orders.store');
Route::get('/pesanan', [CustomerOrderController::class, 'create'])->name('customer-orders.menu');
Route::get('/pesanan/{order}', [CustomerOrderController::class, 'track'])
    ->whereNumber('order')
    ->middleware('signed')
    ->name('customer-orders.track');
Route::get('/pesanan/{order}/status', [CustomerOrderController::class, 'trackStatus'])
    ->whereNumber('order')
    ->middleware('signed')
    ->name('customer-orders.status');

Route::middleware('auth')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::middleware('can:manage-employees')->group(function () {
        Route::get('/karyawan', [EmployeeController::class, 'index'])->name('employees.index');
        Route::get('/karyawan/tambah', [EmployeeController::class, 'create'])->name('employees.create');
        Route::post('/karyawan', [EmployeeController::class, 'store'])->name('employees.store');
        Route::get('/karyawan/{employee}/edit', [EmployeeController::class, 'edit'])->whereNumber('employee')->name('employees.edit');
        Route::put('/karyawan/{employee}', [EmployeeController::class, 'update'])->whereNumber('employee')->name('employees.update');
        Route::delete('/karyawan/{employee}', [EmployeeController::class, 'destroy'])->whereNumber('employee')->name('employees.destroy');
        Route::get('/pengajuan-shift/notifikasi', [ShiftChangeRequestController::class, 'notifications'])
            ->name('shift-requests.notifications');
        Route::post('/pengajuan-shift/{shiftRequest}/setujui', [ShiftChangeRequestController::class, 'approve'])
            ->whereNumber('shiftRequest')
            ->name('shift-requests.approve');
        Route::post('/pengajuan-shift/{shiftRequest}/tolak', [ShiftChangeRequestController::class, 'reject'])
            ->whereNumber('shiftRequest')
            ->name('shift-requests.reject');
    });

    Route::middleware('can:manage-products')->group(function () {
        Route::get('/produk', [ProductController::class, 'index'])->name('products.index');
        Route::get('/produk/tambah', [ProductController::class, 'create'])->name('products.create');
        Route::post('/produk', [ProductController::class, 'store'])->name('products.store');
        Route::post('/kategori', [ProductController::class, 'storeCategory'])->name('categories.store');
        Route::delete('/kategori/{category}', [ProductController::class, 'destroyCategory'])->whereNumber('category')->name('categories.destroy');
        Route::get('/produk/{product}/edit', [ProductController::class, 'edit'])->whereNumber('product')->name('products.edit');
        Route::put('/produk/{product}', [ProductController::class, 'update'])->whereNumber('product')->name('products.update');
        Route::delete('/produk/{product}', [ProductController::class, 'destroy'])->whereNumber('product')->name('products.destroy');
    });

    Route::middleware('can:manage-stocks')->group(function () {
        Route::get('/stok', [StockController::class, 'index'])->name('stocks.index');
        Route::post('/stok', [StockController::class, 'store'])->name('stocks.store');
        Route::delete('/stok/{stock}', [StockController::class, 'destroy'])->whereNumber('stock')->name('stocks.destroy');
    });

    Route::get('/riwayat', [HistoryController::class, 'index'])
        ->middleware('can:cashier')
        ->name('history.index');
    Route::middleware('can:view-sales')->group(function () {
        Route::get('/transaksi-penjualan', [SalesController::class, 'index'])->name('sales.index');
        Route::get('/transaksi-penjualan/laporan/cetak', [SalesController::class, 'printReport'])
            ->middleware('can:manage-employees')
            ->name('sales.print');
        Route::get('/transaksi-penjualan/laporan/csv', [SalesController::class, 'exportReport'])
            ->middleware('can:manage-employees')
            ->name('sales.export');
        Route::get('/transaksi-penjualan/{sale}', [SalesController::class, 'show'])
            ->whereNumber('sale')
            ->middleware('can:cashier')
            ->name('sales.show');
    });
    Route::post('/transaksi-penjualan', [SalesController::class, 'store'])
        ->middleware('can:cashier')
        ->name('sales.store');
    Route::post('/pengajuan-shift', [ShiftChangeRequestController::class, 'store'])
        ->middleware('can:cashier')
        ->name('shift-requests.store');

    Route::middleware('can:cashier')->group(function () {
        Route::get('/order-pelanggan', [CustomerOrderController::class, 'cashierIndex'])
            ->name('customer-orders.cashier.index');
        Route::get('/order-pelanggan/notifikasi', [CustomerOrderController::class, 'notifications'])
            ->name('customer-orders.notifications');
        Route::get('/order-pelanggan/{order}', [CustomerOrderController::class, 'cashierShow'])
            ->whereNumber('order')
            ->name('customer-orders.cashier.show');
        Route::post('/order-pelanggan/{order}/batal', [CustomerOrderController::class, 'reject'])
            ->whereNumber('order')
            ->name('customer-orders.cashier.reject');
        Route::post('/order-pelanggan/{order}/selesaikan', [CustomerOrderController::class, 'complete'])
            ->whereNumber('order')
            ->name('customer-orders.cashier.complete');
    });

    Route::get('/profil', [ProfileController::class, 'show'])->name('profile.show');
    Route::put('/profil', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('/profil/foto', [ProfileController::class, 'updatePhoto'])->name('profile.photo.update');
    Route::put('/profil/password', [ProfileController::class, 'updatePassword'])->name('profile.password.update');
});
