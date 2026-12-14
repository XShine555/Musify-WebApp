// Holds one object URL for a locally chosen file and revokes it when replaced, released or when
// the owning component is destroyed. Create it while a component initializes.
export class ObjectUrlPreview {
	url = $state<string | null>(null);

	constructor() {
		$effect(() => () => this.release());
	}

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
