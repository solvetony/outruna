import { l, u, W as We, P, A, a as u$1, t, i } from './index-CIuPQOOp.js';
import { G } from './ConnectWalletView-BLywHxyt-CI2wT-eG.js';
import './QrCode-cA9rnMIN-C66x-8WW.js';
import './ModalFooter-BldNwiHO-BzMCw2tc.js';
import './CopyableText-CQapvaMr-xUhF0JSv.js';
import './check-BoiGIg7W.js';
import './createLucideIcon-B9pqX0ff.js';
import './copy-rARqYpB9.js';
import './Link-BdDilT2T-xosFC5c0.js';
import './EmailInputForm-Cqo1mda8-D51WE0kh.js';
import './ErrorMessage-D8VaAP5m-Ca6BGc3L.js';
import './useI18n-DJGbXMkU-D6Tyuk7T.js';
import './WalletCards-DH1rqayz-BYADIx5D.js';
import './styles-DVyDvTdj-C9nWF5Fv.js';
import './Screen-Dtn4lspb-DWI3eoNp.js';
import './index-CWARkn2w-BZ1Vh3ev.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
