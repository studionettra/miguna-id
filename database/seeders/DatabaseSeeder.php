<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Default Site Settings
        SiteSetting::set('site_name', 'Miguna');
        SiteSetting::set('support_email', 'support@miguna.id');
        SiteSetting::set('contact_phone', '081234567890');

        // Default Accounts (strictly restricted to local/testing environments)
        if (app()->environment(['local', 'testing'])) {
            $defaultUsers = [
                [
                    'name' => 'Admin Miguna',
                    'email' => 'admin@miguna.id',
                    'role' => 'admin',
                ],
                [
                    'name' => 'Member Test',
                    'email' => 'member@miguna.id',
                    'role' => 'member',
                ],
            ];

            foreach ($defaultUsers as $userData) {
                $user = User::firstOrNew(['email' => $userData['email']]);

                if (! $user->exists) {
                    $user->forceFill([
                        'name' => $userData['name'],
                        'role' => $userData['role'],
                        'email_verified_at' => now(),
                        'password' => Hash::make('password'),
                        'remember_token' => Str::random(10),
                    ])->save();
                }
            }
        }

        // Default Categories
        $categories = [
            [
                'name' => 'Worksheet Anak',
                'slug' => 'worksheet-anak',
                'description' => 'Lembar aktivitas dan materi belajar anak dalam format PDF siap cetak.',
            ],
            [
                'name' => 'Web App',
                'slug' => 'web-app',
                'description' => 'Aplikasi web, starter kit, dan komponen sistem siap pakai.',
            ],
            [
                'name' => 'Google Sheet',
                'slug' => 'google-sheet',
                'description' => 'Template spreadsheet siap salin untuk pencatatan keuangan dan operasional usaha.',
            ],
            [
                'name' => 'Canva',
                'slug' => 'canva',
                'description' => 'Template desain grafis siap sunting menggunakan akun Canva.',
            ],
        ];

        foreach ($categories as $categoryData) {
            Category::updateOrCreate(
                ['slug' => $categoryData['slug']],
                [
                    'name' => $categoryData['name'],
                    'description' => $categoryData['description'],
                    'is_active' => true,
                ]
            );
        }
    }
}
