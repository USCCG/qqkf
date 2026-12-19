/** Offers text to the user as a file. */
export function download(name: string, contents: string, type = 'application/json'): void {
	const link = document.createElement('a');
	link.href = URL.createObjectURL(new Blob([contents], { type }));
	link.download = name;
	link.click();
	URL.revokeObjectURL(link.href);
}
