<?php

namespace App\Http\Requests;

use App\Rules\TurnstileRule;
use Laravel\Fortify\Http\Requests\SendPasswordResetLinkRequest;

class TurnstilePasswordResetLinkRequest extends SendPasswordResetLinkRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $requiresTurnstile = TurnstileRule::isRequired();

        return array_merge(parent::rules(), [
            'cf-turnstile-response' => $requiresTurnstile ? ['required', new TurnstileRule] : [],
        ]);
    }

    /**
     * Get the error messages for the defined validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'cf-turnstile-response.required' => 'Verifikasi Turnstile diperlukan.',
        ];
    }
}
