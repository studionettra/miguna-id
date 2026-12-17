<?php

namespace App\Http\Controllers\Member;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;

class ProfileController extends Controller
{
    /**
     * Redirect legacy member profile route to unified settings profile page.
     */
    public function edit(): RedirectResponse
    {
        return redirect()->route('profile.edit');
    }
}
