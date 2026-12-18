import axios from 'axios';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import 'trix/dist/trix.css';
import EditorUploadController from '@/actions/App/Http/Controllers/Admin/EditorUploadController';
import { cn } from '@/lib/utils';

interface TrixEditorProps {
    value?: string;
    onChange: (value: string) => void;
    placeholder?: string;
    id?: string;
    uploadUrl?: string;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = /^image\/(jpeg|jpg|png|webp|gif)$/i;

export function TrixEditor({
    value = '',
    onChange,
    placeholder = '',
    id = 'trix-editor',
    uploadUrl,
    size = 'md',
    className,
}: TrixEditorProps) {
    const trixInputRef = useRef<HTMLInputElement>(null);
    const trixEditorRef = useRef<any>(null);
    const lastEmittedRef = useRef<string>(value);
    const valueRef = useRef<string>(value);
    valueRef.current = value;
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;
    const resolvedUploadUrl = uploadUrl || EditorUploadController.store.url();

    useEffect(() => {
        const editorElement = trixEditorRef.current;
        if (!editorElement) return;

        let isMounted = true;
        void import('trix').catch(() => {});

        const handleInitialize = () => {
            if (!isMounted) return;
            const currentValue = valueRef.current;
            if (currentValue && editorElement.editor) {
                editorElement.editor.loadHTML(currentValue);
                lastEmittedRef.current = currentValue;
            }
        };

        const handleTrixChange = (event: any) => {
            const html =
                trixInputRef.current?.value ??
                event?.target?.value ??
                event?.target?.innerHTML ??
                '';
            lastEmittedRef.current = html;
            onChangeRef.current(html);
        };

        const handleFileAccept = (event: any) => {
            const file: File | undefined = event?.file;
            if (!file) {
                event.preventDefault();
                return;
            }

            if (!ALLOWED_IMAGE_MIME.test(file.type)) {
                event.preventDefault();
                toast.error(
                    'Hanya berkas gambar (JPG, PNG, WEBP, GIF) yang dapat disisipkan ke editor.',
                );
                return;
            }

            if (file.size > MAX_IMAGE_BYTES) {
                event.preventDefault();
                toast.error('Ukuran gambar editor maksimal 2 MB.');
            }
        };

        const handleAttachmentAdd = (event: any) => {
            const attachment = event?.attachment;
            if (!attachment?.file) return;

            const formData = new FormData();
            formData.append('file', attachment.file);

            axios
                .post<{ url: string }>(resolvedUploadUrl, formData, {
                    onUploadProgress: (progressEvent) => {
                        if (progressEvent.total) {
                            const percent = Math.round(
                                (progressEvent.loaded / progressEvent.total) *
                                    100,
                            );
                            attachment.setUploadProgress(percent);
                        }
                    },
                })
                .then((response) => {
                    attachment.setAttributes({
                        url: response.data.url,
                        href: response.data.url,
                    });
                })
                .catch(() => {
                    attachment.remove();
                    toast.error(
                        'Gagal mengunggah gambar ke server. Pastikan gambar valid dan maksimal 2 MB.',
                    );
                });
        };

        editorElement.addEventListener('trix-initialize', handleInitialize);
        editorElement.addEventListener('trix-change', handleTrixChange);
        editorElement.addEventListener('trix-file-accept', handleFileAccept);
        editorElement.addEventListener(
            'trix-attachment-add',
            handleAttachmentAdd,
        );

        return () => {
            isMounted = false;
            editorElement.removeEventListener(
                'trix-initialize',
                handleInitialize,
            );
            editorElement.removeEventListener('trix-change', handleTrixChange);
            editorElement.removeEventListener(
                'trix-file-accept',
                handleFileAccept,
            );
            editorElement.removeEventListener(
                'trix-attachment-add',
                handleAttachmentAdd,
            );
        };
    }, [resolvedUploadUrl]);

    useEffect(() => {
        const editorElement = trixEditorRef.current;
        if (!editorElement?.editor) return;

        if (value !== lastEmittedRef.current) {
            lastEmittedRef.current = value;
            editorElement.editor.loadHTML(value || '');
        }
    }, [value]);

    return (
        <div
            className={cn(
                'trix-wrapper premium-editor border-input bg-background focus-within:border-ring focus-within:ring-ring/30 overflow-hidden rounded-xl border shadow-2xs transition-colors focus-within:ring-[3px] dark:bg-[#0b130a]/80',
                size === 'sm' && 'premium-editor--sm',
                size === 'lg' && 'premium-editor--lg',
                className,
            )}
        >
            <input
                id={id}
                type="hidden"
                name="content"
                ref={trixInputRef}
                defaultValue={value}
            />
            <trix-editor
                input={id}
                ref={trixEditorRef}
                placeholder={placeholder}
                className="trix-content"
            />
        </div>
    );
}
