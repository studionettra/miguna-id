<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'product_id',
        'product_variation_id',
        'bundle_id',
        'price',
        'quantity',
        'download_count',
        'drive_permission_id',
        'drive_access_email',
        'drive_granted_at',
        'suspicious_flagged_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'drive_granted_at' => 'datetime',
            'suspicious_flagged_at' => 'datetime',
        ];
    }

    public function bundle()
    {
        return $this->belongsTo(ProductBundle::class, 'bundle_id');
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function product()
    {
        return $this->belongsTo(Product::class);
    }

    public function productVariation()
    {
        return $this->belongsTo(ProductVariation::class);
    }

    public function review()
    {
        return $this->hasOne(Review::class);
    }

    public function license()
    {
        return $this->hasOne(License::class);
    }

    public function downloads()
    {
        return $this->hasMany(Download::class);
    }
}
