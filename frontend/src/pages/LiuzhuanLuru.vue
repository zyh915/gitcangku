<template>
  <div class="liuzhuanluru sy-yemian">
    <div class="sy-yemiantoubu">
      <div>
        <h2 class="sy-yemianbiaoti">跨境流转与存证</h2>
        <p class="sy-fubiaoti">商品建档 → 角色私钥签名流转上链 → 电子单证 SHA-256 指纹存证</p>
      </div>
      <el-tag type="info" effect="plain">
        {{ shangpinLiebiao.length }} 个商品批次 · {{ danzhengLiebiao.length }} 份单证
      </el-tag>
    </div>

    <el-row :gutter="16" class="sy-jianju-shang">
      <!-- 商品建档 -->
      <el-col :xs="24" :lg="12">
        <el-card class="sy-kapian" shadow="never">
          <template #header>
            <div class="sy-mokuaitoubu">
              <span class="sy-mokuaibiaoti">① 跨境商品批次建档</span>
              <span class="danwei-tishi">建档后才可提交流转事件</span>
            </div>
          </template>
          <el-form :model="shangpinBiaodan" label-position="top">
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="商品编码" required>
                  <el-input v-model="shangpinBiaodan.shangpinBianma" placeholder="如 AUS-BEEF-001" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="商品名称" required>
                  <el-input v-model="shangpinBiaodan.shangpinMingcheng" placeholder="如 澳洲谷饲牛排" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="原产地">
                  <el-input v-model="shangpinBiaodan.yuanchandi" placeholder="如 澳大利亚墨尔本" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="规格">
                  <el-input v-model="shangpinBiaodan.guige" placeholder="如 500g/袋" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="批次号">
                  <el-input v-model="shangpinBiaodan.piciHao" placeholder="留空自动生成" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="指定溯源码">
                  <el-input v-model="shangpinBiaodan.suyuanMa" placeholder="留空自动生成" />
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
          <el-button type="primary" :loading="jiandangZhong" @click="tijiaoJiandang">
            建档并生成溯源码
          </el-button>
        </el-card>
      </el-col>

      <!-- 已建档商品 -->
      <el-col :xs="24" :lg="12">
        <el-card class="sy-kapian" shadow="never">
          <template #header>
            <div class="sy-mokuaitoubu">
              <span class="sy-mokuaibiaoti">② 已建档商品</span>
              <div class="sousuo-hang">
                <el-input
                  v-model="shangpinGuanjianci"
                  size="small"
                  placeholder="按溯源码筛选"
                  clearable
                  class="sousuo-shuru"
                  @keyup.enter="jiazaiShangpin"
                  @clear="jiazaiShangpin"
                />
                <el-button size="small" @click="jiazaiShangpin">查询</el-button>
              </div>
            </div>
          </template>
          <el-table :data="shangpinLiebiao" size="small" height="258" empty-text="暂无商品档案，请先建档">
            <el-table-column prop="suyuanMa" label="溯源码" width="132">
              <template #default="{ row }">
                <span class="sy-dengkuan">{{ row.suyuanMa }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="shangpinMingcheng" label="商品名称" min-width="110" show-overflow-tooltip />
            <el-table-column prop="shangpinBianma" label="商品编码" min-width="110" show-overflow-tooltip />
            <el-table-column prop="yuanchandi" label="原产地" min-width="100" show-overflow-tooltip />
            <el-table-column label="操作" width="76" align="center">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="xuanzeShangpin(row)">选用</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="sy-jianju-shang">
      <!-- 流转事件录入 -->
      <el-col :xs="24" :lg="12">
        <el-card class="sy-kapian" shadow="never">
          <template #header>
            <div class="sy-mokuaitoubu">
              <span class="sy-mokuaibiaoti">③ 流转事件录入（Ed25519 签名上链）</span>
            </div>
          </template>
          <el-form :model="shijianBiaodan" label-position="top">
            <el-form-item label="溯源码" required>
              <el-select
                v-model="shijianBiaodan.suyuanMa"
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入溯源码"
                class="quankuan"
              >
                <el-option
                  v-for="xiang in shangpinLiebiao"
                  :key="xiang.suyuanMa"
                  :label="`${xiang.suyuanMa} · ${xiang.shangpinMingcheng}`"
                  :value="xiang.suyuanMa"
                />
              </el-select>
            </el-form-item>
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="操作角色" required>
                  <el-select v-model="shijianBiaodan.caozuoJuese" placeholder="选择角色" class="quankuan" @change="chuliJueseBianhua">
                    <el-option
                      v-for="xiang in jueseXuanxiangLiebiao"
                      :key="xiang.juese"
                      :label="xiang.mingcheng"
                      :value="xiang.juese"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="流转环节" required>
                  <el-select v-model="shijianBiaodan.huanjie" placeholder="先选择角色" class="quankuan">
                    <el-option
                      v-for="huanjie in keXuanHuanjie"
                      :key="huanjie"
                      :label="huanjieMingchengZidian[huanjie] || huanjie"
                      :value="huanjie"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="发生地点" required>
              <el-input v-model="shijianBiaodan.didian" placeholder="如 海口自贸港保税仓库" />
            </el-form-item>
            <el-row :gutter="12">
              <el-col :span="12">
                <el-form-item label="关联单证名称">
                  <el-input v-model="shijianBiaodan.danzhengMingcheng" placeholder="可留空" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="单证 SHA-256 指纹">
                  <el-input v-model="shijianBiaodan.danzhengHash" placeholder="可在右侧上传存证后填入" />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="备注">
              <el-input v-model="shijianBiaodan.beizhu" type="textarea" :rows="2" placeholder="可留空" />
            </el-form-item>
          </el-form>
          <el-button type="primary" :loading="tijiaoZhong" @click="tijiaoShijian">
            签名并提交上链
          </el-button>
        </el-card>
      </el-col>

      <!-- 电子单证存证 -->
      <el-col :xs="24" :lg="12">
        <el-card class="sy-kapian" shadow="never">
          <template #header>
            <div class="sy-mokuaitoubu">
              <span class="sy-mokuaibiaoti">④ 电子单证存证</span>
              <el-upload
                :auto-upload="false"
                :show-file-list="false"
                :on-change="chuliDanzhengXuanze"
              >
                <el-button size="small" :loading="danzhengShangchuanZhong">上传单证原件</el-button>
              </el-upload>
            </div>
          </template>

          <div v-if="zuijinDanzheng" class="zuijin-danzheng">
            <div class="zuijin-yiti">
              <el-tag type="success" effect="plain">存证成功</el-tag>
              <span class="zuijin-mingcheng">{{ zuijinDanzheng.danzhengMingcheng }}</span>
            </div>
            <div class="zuijin-haxi sy-dengkuan">{{ zuijinDanzheng.danzhengHash }}</div>
            <el-button size="small" type="primary" plain @click="tianruLiuzhuanBiaodan">
              填入流转表单
            </el-button>
          </div>

          <el-table :data="danzhengLiebiao" size="small" height="252" empty-text="暂无已存证单证">
            <el-table-column prop="danzhengMingcheng" label="单证名称" min-width="120" show-overflow-tooltip />
            <el-table-column label="大小" width="80" align="right">
              <template #default="{ row }">
                <span class="sy-shuzidenkuan">{{ syGeshihuaWenjianDaxiao(row.wenjianDaxiao) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="SHA-256" min-width="150">
              <template #default="{ row }">
                <span class="sy-dengkuan">{{ syDuanHaxi(row.danzhengHash, 10, 6) }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="shangchuanShijian" label="上传时间" width="150">
              <template #default="{ row }">
                <span class="sy-shuzidenkuan">{{ syGeshihuaShijian(row.shangchuanShijian) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="原件" width="62" align="center">
              <template #default="{ row }">
                <el-link
                  type="primary"
                  :href="pinjieXiazaiDizhi(row.danzhengBianhao)"
                  target="_blank"
                  :underline="false"
                >
                  下载
                </el-link>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { huoquShangpinLiebiao, chuangjianShangpinDangan } from '../api/shangpinApi.js';
import { tijiaoSuyuanShijian } from '../api/suyuanApi.js';
import {
  huoquDanzhengLiebiao,
  shangchuanDanzhengWenjian,
  pinjieXiazaiDizhi,
} from '../api/danZhengApi.js';
import { jueseXuanxiangLiebiao, huanjieMingchengZidian } from '../peizhi/jueseZidian.js';
import {
  syDuanHaxi,
  syGeshihuaShijian,
  syGeshihuaWenjianDaxiao,
} from '../gongju/syGeshihua.js';

const shangpinLiebiao = ref([]);
const danzhengLiebiao = ref([]);
const shangpinGuanjianci = ref('');
const jiandangZhong = ref(false);
const tijiaoZhong = ref(false);
const danzhengShangchuanZhong = ref(false);
const zuijinDanzheng = ref(null);

const shangpinBiaodan = reactive({
  shangpinBianma: '',
  shangpinMingcheng: '',
  yuanchandi: '',
  guige: '',
  piciHao: '',
  suyuanMa: '',
});

const shijianBiaodan = reactive({
  suyuanMa: '',
  caozuoJuese: '',
  huanjie: '',
  didian: '',
  danzhengMingcheng: '',
  danzhengHash: '',
  beizhu: '',
});

// 当前角色允许提交的流转环节
const keXuanHuanjie = computed(() => {
  const dangqian = jueseXuanxiangLiebiao.find((xiang) => xiang.juese === shijianBiaodan.caozuoJuese);
  return dangqian ? dangqian.yunxuHuanjie : [];
});

// 切换角色时同步重置环节并填入默认地点
function chuliJueseBianhua(juese) {
  const dangqian = jueseXuanxiangLiebiao.find((xiang) => xiang.juese === juese);
  shijianBiaodan.huanjie = dangqian?.yunxuHuanjie?.[0] || '';
  shijianBiaodan.didian = dangqian?.morenDidian || '';
}

async function jiazaiShangpin() {
  try {
    const jieguo = await huoquShangpinLiebiao(shangpinGuanjianci.value);
    shangpinLiebiao.value = jieguo.shuju || [];
  } catch (err) {
    ElMessage.error(err.message || '加载商品档案失败');
  }
}

async function jiazaiDanzheng() {
  try {
    const jieguo = await huoquDanzhengLiebiao();
    danzhengLiebiao.value = jieguo.shuju || [];
  } catch (err) {
    ElMessage.error(err.message || '加载单证列表失败');
  }
}

// 提交商品建档
async function tijiaoJiandang() {
  if (!shangpinBiaodan.shangpinBianma.trim() || !shangpinBiaodan.shangpinMingcheng.trim()) {
    ElMessage.warning('商品编码与商品名称为必填项');
    return;
  }

  jiandangZhong.value = true;
  try {
    const jieguo = await chuangjianShangpinDangan({ ...shangpinBiaodan });
    ElMessage.success(`建档成功，溯源码：${jieguo.shuju?.suyuanMa}`);
    shijianBiaodan.suyuanMa = jieguo.shuju?.suyuanMa || '';

    shangpinBiaodan.shangpinBianma = '';
    shangpinBiaodan.shangpinMingcheng = '';
    shangpinBiaodan.yuanchandi = '';
    shangpinBiaodan.guige = '';
    shangpinBiaodan.piciHao = '';
    shangpinBiaodan.suyuanMa = '';

    await jiazaiShangpin();
  } catch (err) {
    ElMessage.error(err.message || '商品建档失败');
  } finally {
    jiandangZhong.value = false;
  }
}

// 从列表选用某商品批次
function xuanzeShangpin(shangpin) {
  shijianBiaodan.suyuanMa = shangpin.suyuanMa;
  ElMessage.info(`已选用 ${shangpin.suyuanMa} · ${shangpin.shangpinMingcheng}`);
}

// 提交带角色签名的流转事件
async function tijiaoShijian() {
  if (!shijianBiaodan.suyuanMa.trim()) {
    ElMessage.warning('请先选择或输入溯源码');
    return;
  }
  if (!shijianBiaodan.caozuoJuese || !shijianBiaodan.huanjie) {
    ElMessage.warning('请选择操作角色与流转环节');
    return;
  }
  if (!shijianBiaodan.didian.trim()) {
    ElMessage.warning('请填写发生地点');
    return;
  }

  tijiaoZhong.value = true;
  try {
    const jieguo = await tijiaoSuyuanShijian({ ...shijianBiaodan });
    ElMessage.success(`流转事件已签名上链，区块 #${jieguo.qukuai?.index}`);
    shijianBiaodan.beizhu = '';
    shijianBiaodan.danzhengMingcheng = '';
    shijianBiaodan.danzhengHash = '';
  } catch (err) {
    ElMessage.error(err.message || '上链失败');
  } finally {
    tijiaoZhong.value = false;
  }
}

// 选择单证文件后立即上传存证
async function chuliDanzhengXuanze(shangchuanWenjian) {
  const yuanwenjian = shangchuanWenjian?.raw;
  if (!yuanwenjian) {
    return;
  }

  danzhengShangchuanZhong.value = true;
  try {
    const jieguo = await shangchuanDanzhengWenjian(yuanwenjian);
    zuijinDanzheng.value = jieguo.shuju;
    ElMessage.success('单证已存证，已生成 SHA-256 指纹');
    await jiazaiDanzheng();
  } catch (err) {
    ElMessage.error(err.message || '单证上传失败');
  } finally {
    danzhengShangchuanZhong.value = false;
  }
}

// 把最近存证的单证信息填入流转事件表单
function tianruLiuzhuanBiaodan() {
  if (!zuijinDanzheng.value) {
    return;
  }
  shijianBiaodan.danzhengMingcheng = zuijinDanzheng.value.danzhengMingcheng;
  shijianBiaodan.danzhengHash = zuijinDanzheng.value.danzhengHash;
  ElMessage.success('已填入流转事件的单证字段');
}

onMounted(() => {
  jiazaiShangpin();
  jiazaiDanzheng();
});
</script>

<style scoped>
.quankuan {
  width: 100%;
}

.danwei-tishi {
  font-size: 12px;
  color: var(--sy-cizi);
}

.sousuo-hang {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sousuo-shuru {
  width: 150px;
}

.zuijin-danzheng {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  background-color: rgba(40, 205, 65, 0.08);
  border: 1px solid rgba(40, 205, 65, 0.24);
}

.zuijin-yiti {
  display: flex;
  align-items: center;
  gap: 8px;
}

.zuijin-mingcheng {
  font-size: 13px;
  font-weight: 500;
}

.zuijin-haxi {
  flex: 1;
  min-width: 160px;
  font-size: 12px;
  color: var(--sy-cizi);
}
</style>
