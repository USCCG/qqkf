// Google Identity Services, loaded from Google only once the user asks for Drive.

interface TokenResponse {
	access_token?: string;
	error?: string;
}

interface TokenClient {
	requestAccessToken(): void;
}

declare global {
	interface Window {
		google?: {
			accounts: {
				oauth2: {
					initTokenClient(config: {
						client_id: string;
						scope: string;
						callback: (response: TokenResponse) => void;
						error_callback: () => void;
					}): TokenClient;
				};
			};
		};
	}
}

const scriptUrl = 'https://accounts.google.com/gsi/client';

export function loadGoogleAuth(): Promise<void> {
	if (window.google) return Promise.resolve();
	return new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = scriptUrl;
		script.onload = () => {
			resolve();
		};
		script.onerror = () => {
			script.remove();
			reject(new Error('Google sign-in could not be loaded'));
		};
		document.head.append(script);
	});
}

/**
 * A short-lived token for the app's own Drive folder. Call it straight from a click, after
 * loadGoogleAuth, or the browser will block Google's window.
 */
export function requestToken(clientId: string): Promise<string> {
	return new Promise((resolve, reject) => {
		const failed = (): void => {
			reject(new Error('Google sign-in failed'));
		};
		if (!window.google) {
			failed();
			return;
		}
		window.google.accounts.oauth2
			.initTokenClient({
				client_id: clientId,
				scope: 'https://www.googleapis.com/auth/drive.appdata',
				callback: (response) => {
					if (response.access_token) resolve(response.access_token);
					else failed();
				},
				error_callback: failed
			})
			.requestAccessToken();
	});
}
