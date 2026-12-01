import { l, u, W as We, P, A, a as u$1, t, i } from './index-BCUExil_.js';
import { G } from './ConnectWalletView-BLywHxyt-C9jTUhYB.js';
import './QrCode-cA9rnMIN-BEBYQEFx.js';
import './ModalFooter-BldNwiHO-DADovvBn.js';
import './CopyableText-CQapvaMr-CjWo4AOm.js';
import './check-DBkb1GHz.js';
import './createLucideIcon-DcJG6XcF.js';
import './copy-Cow12NuB.js';
import './Link-BdDilT2T-EdE-HTZM.js';
import './EmailInputForm-Cqo1mda8-0wqSEwAn.js';
import './ErrorMessage-D8VaAP5m-D9hRgC5m.js';
import './useI18n-DJGbXMkU-C7VxKG40.js';
import './WalletCards-DH1rqayz-W9hWnIJT.js';
import './styles-DVyDvTdj-BqT1KQnv.js';
import './Screen-Dtn4lspb-BQ6l2AA1.js';
import './index-CWARkn2w-CYj5ok_e.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
