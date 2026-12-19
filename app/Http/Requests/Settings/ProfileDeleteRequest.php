<?php

namespace App\Http\Requests\Settings;

use App\Concerns\PasswordValidationRules;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ProfileDeleteRequest extends FormRequest
{
    use PasswordValidationRules;

    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && ! $user->isStaff();
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $user = $this->user();

        if ($user !== null && ! ($user->has_password ?? true)) {
            return [
                'confirm_email' => [
                    'required',
                    'email',
                    function (string $attribute, mixed $value, \Closure $fail) use ($user): void {
                        if (mb_strtolower(trim((string) $value)) !== mb_strtolower(trim((string) $user->email))) {
                            $fail('Alamat email konfirmasi tidak cocok dengan email akun Anda.');
                        }
                    },
                ],
            ];
        }

        return [
            'password' => $this->currentPasswordRules(),
        ];
    }
}
