export type CustomizationOptionType = "text" | "textarea" | "image" | "select";

export interface CustomizationOption {
    id: string;
    label: string;
    type: CustomizationOptionType;
    required: boolean;
    options?: string[];
}

export type CustomizationData = Record<string, string>;
