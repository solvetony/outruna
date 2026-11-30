import { l, u, W as We, P, A, a as u$1, t, i } from './index-wv8tM2g-.js';
import { G } from './ConnectWalletView-BLywHxyt-BRLzx7Kc.js';
import './QrCode-cA9rnMIN-Ddca0UB6.js';
import './ModalFooter-BldNwiHO-Cux01sT_.js';
import './CopyableText-CQapvaMr-BrOv7F09.js';
import './check-DOtdx4I2.js';
import './createLucideIcon-Df_D89Z0.js';
import './copy-XyjSIynZ.js';
import './Link-BdDilT2T-CyCxMy6e.js';
import './EmailInputForm-Cqo1mda8-IreX54UV.js';
import './ErrorMessage-D8VaAP5m-e5wGjvCK.js';
import './useI18n-DJGbXMkU-B-COjGxY.js';
import './WalletCards-DH1rqayz-CeXAd24k.js';
import './styles-DVyDvTdj-JomMFYq6.js';
import './Screen-Dtn4lspb-C4gSsUk8.js';
import './index-CWARkn2w-CnqO9DIE.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
