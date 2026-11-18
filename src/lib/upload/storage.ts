export async function uploadToStorage(
	request: typeof fetch,
	url: string,
	file: File,
	contentType: string,
	signal: AbortSignal
) {
	const signedHeaders =
		new URL(url).searchParams.get('X-Amz-SignedHeaders')?.toLowerCase().split(';') ?? [];
	const headers: Record<string, string> = { 'Content-Type': contentType };
	if (signedHeaders.includes('if-none-match')) {
		headers['If-None-Match'] = '*';
	}

	const response = await request(url, {
		method: 'PUT',
		body: file,
		headers,
		signal,
		credentials: 'omit',
		redirect: 'error'
	});

	if (!response.ok) {
		throw new Error(`Storage rejected the upload (${response.status}).`);
	}
}
