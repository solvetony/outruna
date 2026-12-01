import { l, u, W as We, P, A, a as u$1, t, i } from './index-8TW6E1v3.js';
import { G } from './ConnectWalletView-BLywHxyt-DstkwJTx.js';
import './QrCode-cA9rnMIN-DoxeHbUY.js';
import './ModalFooter-BldNwiHO-Dz7OQEKI.js';
import './CopyableText-CQapvaMr-DORXGOhO.js';
import './check-6hWXMYFL.js';
import './createLucideIcon-B5vbGF8e.js';
import './copy-DXxV3CZr.js';
import './Link-BdDilT2T-DyvqrdIv.js';
import './EmailInputForm-Cqo1mda8-BSLAPnX7.js';
import './ErrorMessage-D8VaAP5m-DzrS4KCR.js';
import './useI18n-DJGbXMkU-q753s9-V.js';
import './WalletCards-DH1rqayz-B39Z7tSk.js';
import './styles-DVyDvTdj-BaCIIUv6.js';
import './Screen-Dtn4lspb-CTqCLqaL.js';
import './index-CWARkn2w-BC_Ool2C.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
