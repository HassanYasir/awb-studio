import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export const printPdf = (uri: string) => Print.printAsync({ uri });
export const sharePdf = (uri: string) => Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
