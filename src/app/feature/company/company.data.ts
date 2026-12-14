import companyData from '../../../data/company/company.json';
import {
	COMPANY_SOCIAL_KEYS,
	CompanyCurrency,
	CompanyProfile,
	CompanySocialKey,
	CompanySocials,
	CompanyStructuredData,
	SeoMetadata,
	SeoPageOverride,
} from './company.interface';

type RawCompanyProfile = Partial<
	Omit<CompanyProfile, 'defaultSeo' | 'pageSeo' | 'socials' | 'structuredData'>
> & {
	currency?: Partial<CompanyCurrency>;
	socials?: Partial<Record<CompanySocialKey, { url?: string } | undefined>>;
	defaultSeo?: Partial<SeoMetadata>;
	pageSeo?: Record<string, SeoPageOverride | undefined>;
	structuredData?: Partial<CompanyStructuredData>;
};

const rawCompanyProfile = companyData as RawCompanyProfile;
const companySocials = _normalizeSocials(rawCompanyProfile.socials);

/** Public profile links that schema.org `sameAs` should list (not chats, maps or delivery apps). */
const SAME_AS_SOCIAL_KEYS: CompanySocialKey[] = [
	'telegram',
	'instagram',
	'facebook',
	'tiktok',
	'youtube',
	'threads',
	'x',
	'linkedin',
	'pinterest',
	'googleBusiness',
	'tripadvisor',
];

export const companyProfile: CompanyProfile = {
	_id: _stringOrFallback(rawCompanyProfile._id, 'demo'),
	name: _stringOrFallback(rawCompanyProfile.name, 'Horeca'),
	lang: _stringOrFallback(rawCompanyProfile.lang, 'uk'),
	locale: _stringOrFallback(rawCompanyProfile.locale, 'uk_UA'),
	siteUrl: _trimTrailingSlash(_stringOrFallback(rawCompanyProfile.siteUrl)),
	logo: _stringOrFallback(rawCompanyProfile.logo, '/logo.png'),
	phone: _stringOrFallback(rawCompanyProfile.phone),
	email: _stringOrFallback(rawCompanyProfile.email),
	address: _stringOrFallback(rawCompanyProfile.address),
	currency: _normalizeCurrency(rawCompanyProfile.currency),
	socials: companySocials,
	defaultSeo: _normalizeSeoMetadata(rawCompanyProfile.defaultSeo, rawCompanyProfile.name),
	pageSeo: _normalizePageSeo(rawCompanyProfile.pageSeo),
	structuredData: _normalizeStructuredData(rawCompanyProfile.structuredData),
};

export const companyTranslateVars = {
	companyName: companyProfile.name,
	companyPhone: companyProfile.phone,
	companyEmail: companyProfile.email,
	companyAddress: companyProfile.address,
	companyAddressLocality: companyProfile.structuredData.addressLocality,
	companySiteUrl: companyProfile.siteUrl,
};

export const companyPhoneHref = phoneHref(companyProfile.phone);
export const companyEmailHref = companyProfile.email ? `mailto:${companyProfile.email}` : '';

function _normalizeSocials(socials: RawCompanyProfile['socials']): CompanySocials {
	return Object.fromEntries(
		COMPANY_SOCIAL_KEYS.map((key) => {
			const url = _stringOrFallback(socials?.[key]?.url);

			return [key, { url, label: _socialLabel(url) }];
		}),
	) as CompanySocials;
}

function _socialLabel(url: string): string {
	return url
		.replace(/^[a-z][a-z0-9+.-]*:(\/\/)?/i, '')
		.replace(/^www\./i, '')
		.replace(/\/+$/, '');
}

function _normalizeCurrency(currency: RawCompanyProfile['currency']): CompanyCurrency {
	return {
		code: _stringOrFallback(currency?.code, 'UAH'),
		icon: _stringOrFallback(currency?.icon, '₴'),
	};
}

function _normalizeSeoMetadata(
	metadata: RawCompanyProfile['defaultSeo'],
	companyName: string | undefined,
): SeoMetadata {
	return {
		title: _stringOrFallback(metadata?.title, _stringOrFallback(companyName, 'Horeca')),
		description: _stringOrFallback(metadata?.description),
		keywords: _stringArrayOrFallback(metadata?.keywords),
		author: _stringOrFallback(metadata?.author, _stringOrFallback(companyName, 'Horeca')),
		robots: _stringOrFallback(metadata?.robots, 'index, follow'),
		image: _stringOrFallback(metadata?.image, '/logo.png'),
		type: _stringOrFallback(metadata?.type, 'website'),
		twitterCard: _stringOrFallback(metadata?.twitterCard, 'summary_large_image'),
	};
}

function _normalizePageSeo(pageSeo: RawCompanyProfile['pageSeo']): Record<string, SeoPageOverride> {
	if (!pageSeo) {
		return {};
	}

	return Object.fromEntries(
		Object.entries(pageSeo).map(([path, metadata]) => [
			path,
			{
				title: _optionalString(metadata?.title),
				description: _optionalString(metadata?.description),
				keywords: Array.isArray(metadata?.keywords)
					? metadata.keywords.filter(
							(keyword): keyword is string =>
								typeof keyword === 'string' && keyword.trim().length > 0,
						)
					: undefined,
				author: _optionalString(metadata?.author),
				robots: _optionalString(metadata?.robots),
				image: _optionalString(metadata?.image),
				type: _optionalString(metadata?.type),
				twitterCard: _optionalString(metadata?.twitterCard),
				canonicalPath: _optionalString(metadata?.canonicalPath),
			},
		]),
	);
}

function _normalizeStructuredData(
	structuredData: RawCompanyProfile['structuredData'],
): CompanyStructuredData {
	return {
		type: _stringOrFallback(structuredData?.type, 'Restaurant'),
		priceRange: _stringOrFallback(structuredData?.priceRange, '$$'),
		servesCuisine: _stringOrFallback(structuredData?.servesCuisine, 'HoReCa'),
		addressLocality: _stringOrFallback(structuredData?.addressLocality, 'Кам’янець-Подільський'),
		addressCountry: _stringOrFallback(structuredData?.addressCountry, 'UA'),
		sameAs: [
			...new Set([
				..._stringArrayOrFallback(structuredData?.sameAs),
				...SAME_AS_SOCIAL_KEYS.map((key) => companySocials[key].url).filter((url) =>
					/^https:\/\//i.test(url),
				),
			]),
		],
		custom: structuredData?.custom,
	};
}

function _stringOrFallback(value: string | null | undefined, fallback = ''): string {
	return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function _optionalString(value: string | null | undefined): string | undefined {
	return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function _stringArrayOrFallback(value: string[] | null | undefined): string[] {
	return Array.isArray(value)
		? value.filter(
				(entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
			)
		: [];
}

function _trimTrailingSlash(value: string): string {
	return value.endsWith('/') ? value.slice(0, -1) : value;
}

/** Builds a `tel:` href from a display phone number, or '' when it has no digits. */
export function phoneHref(phone: string | null | undefined): string {
	if (typeof phone !== 'string') {
		return '';
	}

	const trimmedPhone = phone.trim();

	if (!trimmedPhone) {
		return '';
	}

	const prefix = trimmedPhone.startsWith('+') ? '+' : '';
	const digits = trimmedPhone.replace(/\D/g, '');

	return digits ? `tel:${prefix}${digits}` : '';
}
