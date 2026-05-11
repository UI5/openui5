/*!
 * ${copyright}
 */
import { ErrorCode, IError, ITranslatedError } from "./types";
import "./assets/error.css";
declare function addFontStyles(): void;
declare function checkUI5Fonts(): boolean;
declare function addIllustration(sIllustrationType: string): void;
declare function buildIllustrationMessage(oError: ITranslatedError): string;
declare function getMessageByErrorType(sError: ErrorCode): string;
declare function getIllustrationByErrorType(sError: ErrorCode): string;
declare function getSupportedLanguage(sLang: string): string;
declare function showError(oError: ITranslatedError, sContainerID: string): void;
export declare function translateAndShowError(oError: IError | undefined, sLang: string, sContainerID?: string): ITranslatedError;
export declare const Helper: {
    getSupportedLanguage: typeof getSupportedLanguage;
    getMessageByErrorType: typeof getMessageByErrorType;
    getIllustrationByErrorType: typeof getIllustrationByErrorType;
    buildIllustrationMessage: typeof buildIllustrationMessage;
    showError: typeof showError;
    addFontStyles: typeof addFontStyles;
    addIllustration: typeof addIllustration;
    checkUI5Fonts: typeof checkUI5Fonts;
    STATIC_ID: string;
    STYLE_ID: string;
    mIllustrations: {
        ErrorScreen: {
            id: string;
            svg: string;
        };
        Connection: {
            id: string;
            svg: string;
        };
    };
    oData: {
        fontsLoaded: boolean;
        messages: {
            ar: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            bg: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            ca: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            cs: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            cy: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            da: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            de: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            de_ch: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            el: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            en: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            en_gb: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            es: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            es_mx: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            et: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            fi: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            fr: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            fr_ca: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            he: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            hi: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            hr: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            hu: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            id: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            it: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            ja: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            ko: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            lt: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            lv: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            ms: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            nl: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            no: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            pl: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            pt: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            pt_pt: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            ro: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            ru: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            sh: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            sk: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            sl: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            sv: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            th: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            tr: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            uk: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            vi: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            zh_cn: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
            zh_tw: {
                TENANT_CONNECTION_ERROR: {
                    message: string;
                    description: string;
                };
                UNEXPECTED_ERROR: {
                    message: string;
                    description: string;
                };
            };
        };
    };
};
export {};
//# sourceMappingURL=error.d.ts.map