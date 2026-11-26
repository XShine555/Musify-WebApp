// Holds one object URL for a locally chosen file and revokes it when replaced or released.
export class ObjectUrlPreview {
	url = $state<string | null>(null);

	show(file: Blob): void {
		this.release();
		this.url = URL.createObjectURL(file);
	}

	release(): void {
		if (this.url) {
			URL.revokeObjectURL(this.url);
		}

		this.url = null;
	}
}
