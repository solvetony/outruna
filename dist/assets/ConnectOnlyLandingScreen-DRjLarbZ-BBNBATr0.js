import { l, u, W as We, P, A, a as u$1, t, i } from './index-Dh4ts_wE.js';
import { G } from './ConnectWalletView-BLywHxyt-BmFqmnL-.js';
import './QrCode-cA9rnMIN-BNURJC2-.js';
import './ModalFooter-BldNwiHO-CuLk3ZMg.js';
import './CopyableText-CQapvaMr-BDJIi6VL.js';
import './check-C4Jvd5N8.js';
import './createLucideIcon-Dx3icGN4.js';
import './copy-i1y0WB3U.js';
import './Link-BdDilT2T-DnTKjJLe.js';
import './EmailInputForm-Cqo1mda8-BgtpUGEC.js';
import './ErrorMessage-D8VaAP5m-E4yNtZSX.js';
import './useI18n-DJGbXMkU-Dv22bL1c.js';
import './WalletCards-DH1rqayz-BKQ6v1kw.js';
import './styles-DVyDvTdj-CqmRIo4B.js';
import './Screen-Dtn4lspb-CGyQE6LL.js';
import './index-CWARkn2w-Dn5iGm8S.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
