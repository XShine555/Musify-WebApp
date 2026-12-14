<!-- Tells screen readers what the skeleton shows to everyone else. -->
<script lang="ts">
	let { label = 'Loading…' }: { label?: string } = $props();
</script>

<p class="musify-visually-hidden" role="status">{label}</p>
