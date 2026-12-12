import { l, u, W as We, P, A, a as u$1, t, i } from './index-DA5nTOhS.js';
import { G } from './ConnectWalletView-BLywHxyt-Bc3bPGvp.js';
import './QrCode-cA9rnMIN-DNAvKqsn.js';
import './ModalFooter-BldNwiHO-BryntJdC.js';
import './CopyableText-CQapvaMr-Dg8CZD77.js';
import './check-Bymt1z2I.js';
import './createLucideIcon-vuJ7OMaV.js';
import './copy-Cj7YUPGR.js';
import './Link-BdDilT2T-CX-i0Q_x.js';
import './EmailInputForm-Cqo1mda8-CofX33DD.js';
import './ErrorMessage-D8VaAP5m-B8smsOSF.js';
import './useI18n-DJGbXMkU-BTHMeWRL.js';
import './WalletCards-DH1rqayz-PmmrimUS.js';
import './styles-DVyDvTdj-DUd7YuM7.js';
import './Screen-Dtn4lspb-CekZjMNh.js';
import './index-CWARkn2w-DKEtrc66.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
