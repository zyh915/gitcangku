<template>
  <div class="suyuanchaxun sy-yemian">
    <div class="sy-yemiantoubu">
      <div>
        <h2 class="sy-yemianbiaoti">扫码溯源与验真</h2>
        <p class="sy-fubiaoti">按溯源码聚合全链跨境流转时间轴，并校验每条事件的 Ed25519 数字签名</p>
      </div>
    </div>

    <el-card class="sy-kapian sy-jianju-shang" shadow="never">
      <div class="chaxun-hang">
        <el-input
          v-model="suyuanMa"
          placeholder="请输入溯源码，如 FTP-2026-0001"
          clearable
          class="chaxun-shuru"
          @keyup.enter="chaxunSuyuan"
        >
          <template #append>
            <el-button :loading="chaxunZhong" @click="chaxunSuyuan">查询</el-button>
          </template>
        </el-input>
        <el-tag v-if="jieguo" type="success" effect="plain">
          {{ jieguo.tongji?.zongJiluShu || 0 }} 条流转记录
        </el-tag>
      </div>
    </el-card>

    <el-alert
      v-if="cuowuTishi"
      :title="cuowuTishi"
      type="error"
      show-icon
      :closable="false"
      class="sy-jianju-shang"
    />

    <template v-else-if="jieguo">
      <el-alert
        :title="lianTishi"
        :type="lianYouxiao ? 'success' : 'warning'"
        show-icon
        :closable="false"
        class="sy-jianju-shang"
      />

      <el-row :gutter="16" class="sy-jianju-shang">
        <!-- 商品档案 -->
        <el-col :xs="24" :lg="9">
          <el-card class="sy-kapian" shadow="never">
            <template #header>
              <div class="sy-mokuaitoubu">
                <span class="sy-mokuaibiaoti">商品档案</span>
                <el-tag size="small" effect="plain">{{ jieguo.suyuanMa }}</el-tag>
              </div>
            </template>
            <el-descriptions :column="1" size="small" border>
              <el-descriptions-item label="商品名称">
                {{ jieguo.shangpinXinxi?.shangpinMingcheng || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="商品编码">
                {{ jieguo.shangpinXinxi?.shangpinBianma || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="原产地">
                {{ jieguo.shangpinXinxi?.yuanchandi || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="规格">
                {{ jieguo.shangpinXinxi?.guige || '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="批次号">
                {{ jieguo.shangpinXinxi?.piciHao || '-' }}
              </el-descriptions-item>
            </el-descriptions>

            <div class="tongji-hang">
              <div class="tongji-xiang">
                <span class="tongji-zhi sy-shuzidenkuan">{{ jieguo.tongji?.zongJiluShu || 0 }}</span>
                <span class="tongji-ming">流转记录</span>
              </div>
              <div class="tongji-xiang">
                <span class="tongji-zhi sy-shuzidenkuan">{{ jieguo.tongji?.danzhengShu || 0 }}</span>
                <span class="tongji-ming">单证存证</span>
              </div>
              <div class="tongji-xiang">
                <span class="tongji-zhi sy-shuzidenkuan">{{ jieguo.tongji?.yiQianmingShu || 0 }}</span>
                <span class="tongji-ming">签名有效</span>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 流转时间轴 -->
        <el-col :xs="24" :lg="15">
          <el-card class="sy-kapian" shadow="never">
            <template #header>
              <div class="sy-mokuaitoubu">
                <span class="sy-mokuaibiaoti">全链跨境流转时间轴</span>
                <span class="danwei-tishi">按事件时间升序</span>
              </div>
            </template>

            <el-empty v-if="shijianzhou.length === 0" description="该溯源码暂无上链流转记录" />
            <el-timeline v-else class="shijian-zhou">
              <el-timeline-item
                v-for="xiang in shijianzhou"
                :key="xiang.shijianBianhao"
                :timestamp="syGeshihuaShijian(xiang.shijianchuo)"
                :type="xiang.qianmingYouxiao ? 'success' : 'danger'"
                placement="top"
              >
                <div class="shijian-ka">
                  <div class="shijian-tou">
                    <span class="shijian-huanjie">{{ xiang.huanjieMingcheng }}</span>
                    <el-tag size="small" effect="plain">{{ xiang.jueseMingcheng }}</el-tag>
                    <el-tag
                      size="small"
                      :type="xiang.qianmingYouxiao ? 'success' : 'danger'"
                      effect="light"
                    >
                      {{ xiang.qianmingYouxiao ? '签名有效' : '签名异常' }}
                    </el-tag>
                  </div>
                  <div class="shijian-xing">
                    <span class="shijian-biaoqian">地点</span>
                    <span>{{ xiang.didian || '-' }}</span>
                  </div>
                  <div v-if="xiang.danzhengHash" class="shijian-xing">
                    <span class="shijian-biaoqian">单证</span>
                    <span>{{ xiang.danzhengMingcheng || '电子单证' }}</span>
                    <span class="shijian-haxi sy-dengkuan">{{ syDuanHaxi(xiang.danzhengHash) }}</span>
                  </div>
                  <div v-if="xiang.beizhu" class="shijian-xing">
                    <span class="shijian-biaoqian">备注</span>
                    <span>{{ xiang.beizhu }}</span>
                  </div>
                  <div class="shijian-di">
                    <span class="sy-dengkuan">区块 #{{ xiang.qukuaiSuoyin }} · {{ syDuanHaxi(xiang.qukuaiHash, 10, 6) }}</span>
                    <span v-if="xiang.qianmingShuoming" class="shijian-shuoming">{{ xiang.qianmingShuoming }}</span>
                  </div>
                </div>
              </el-timeline-item>
            </el-timeline>
          </el-card>
        </el-col>
      </el-row>
    </template>

    <!-- 单证验真 -->
    <el-card class="sy-kapian sy-jianju-shang" shadow="never">
      <template #header>
        <div class="sy-mokuaitoubu">
          <span class="sy-mokuaibiaoti">电子单证防伪验真</span>
          <el-upload
            :auto-upload="false"
            :show-file-list="false"
            :on-change="chuliYanzhengXuanze"
          >
            <el-button size="small" :loading="yanzhengZhong">选择待验真文件</el-button>
          </el-upload>
        </div>
      </template>

      <p class="yanzheng-shuoming">
        上传单证原件后重新计算 SHA-256，与区块链存证指纹比对：一致即未被篡改。
      </p>

      <el-alert
        v-if="yanzhengJieguo"
        :title="yanzhengJieguo.xiaoxi"
        :type="yanzhengJieguo.heyanTongguo ? 'success' : 'error'"
        show-icon
        :closable="false"
        class="yanzheng-jieguo"
      >
        <div class="yanzheng-xinxi">
          <div>文件：{{ yanzhengJieguo.shangchuanWenjianming }}</div>
          <div class="sy-dengkuan">SHA-256：{{ yanzhengJieguo.shangchuanHash }}</div>
        </div>
      </el-alert>
    </el-card>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { chaxunSuyuanShijianzhou } from '../api/suyuanApi.js';
import { heyanDanzhengWenjian } from '../api/danZhengApi.js';
import { syDuanHaxi, syGeshihuaShijian } from '../gongju/syGeshihua.js';

const suyuanMa = ref('');
const chaxunZhong = ref(false);
const jieguo = ref(null);
const cuowuTishi = ref('');

const yanzhengZhong = ref(false);
const yanzhengJieguo = ref(null);

const shijianzhou = computed(() => jieguo.value?.shijianzhou || []);
const lianYouxiao = computed(() => Boolean(jieguo.value?.lianZhuangtai?.lianYouxiao));

const lianTishi = computed(() => {
  if (!jieguo.value) {
    return '';
  }
  const lian = jieguo.value.lianZhuangtai || {};
  const jichu = `数据来源：${lian.laiyuanMingcheng || lian.laiyuanJiedian || '-'} · 全链共 ${lian.zongQukuaiShu || 0} 个区块`;
  return lian.lianYouxiao
    ? `${jichu} · 整链校验通过，存证数据可信`
    : `${jichu} · 整链校验异常：${lian.jiaoyanYuanyin || '存在被篡改区块'}`;
});

// 按溯源码聚合查询全链流转时间轴
async function chaxunSuyuan() {
  const ma = suyuanMa.value.trim();
  if (!ma) {
    ElMessage.warning('请输入溯源码');
    return;
  }

  chaxunZhong.value = true;
  cuowuTishi.value = '';
  jieguo.value = null;

  try {
    jieguo.value = await chaxunSuyuanShijianzhou(ma);
    yanzhengJieguo.value = null;
  } catch (err) {
    cuowuTishi.value = err.message || `未找到溯源码 ${ma} 的流转记录`;
  } finally {
    chaxunZhong.value = false;
  }
}

// 上传待验真文件并比对链上存证指纹
async function chuliYanzhengXuanze(shangchuanWenjian) {
  const yuanwenjian = shangchuanWenjian?.raw;
  if (!yuanwenjian) {
    return;
  }

  yanzhengZhong.value = true;
  try {
    yanzhengJieguo.value = await heyanDanzhengWenjian(yuanwenjian, suyuanMa.value);
  } catch (err) {
    ElMessage.error(err.message || '单证验真失败');
  } finally {
    yanzhengZhong.value = false;
  }
}
</script>

<style scoped>
.chaxun-hang {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.chaxun-shuru {
  max-width: 360px;
}

.danwei-tishi {
  font-size: 12px;
  color: var(--sy-cizi);
}

.tongji-hang {
  display: flex;
  gap: 10px;
  margin-top: 14px;
}

.tongji-xiang {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 6px;
  border-radius: 10px;
  background-color: rgba(0, 122, 255, 0.06);
}

.tongji-zhi {
  font-size: 20px;
  font-weight: 650;
  color: var(--el-color-primary);
}

.tongji-ming {
  font-size: 12px;
  color: var(--sy-cizi);
}

.shijian-zhou {
  padding-top: 4px;
  max-height: 520px;
  overflow-y: auto;
}

.shijian-ka {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: rgba(255, 255, 255, 0.72);
  border: 1px solid var(--sy-kapian-biankuang);
}

.shijian-tou {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 6px;
}

.shijian-huanjie {
  font-size: 14px;
  font-weight: 600;
}

.shijian-xing {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 13px;
  color: #3c3c43;
  margin-top: 3px;
}

.shijian-biaoqian {
  color: var(--sy-cizi);
  flex-shrink: 0;
}

.shijian-haxi {
  font-size: 12px;
  color: var(--sy-cizi);
}

.shijian-di {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px dashed rgba(60, 60, 67, 0.12);
  font-size: 12px;
  color: var(--sy-cizi);
}

.shijian-shuoming {
  font-size: 12px;
}

.yanzheng-shuoming {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--sy-cizi);
}

.yanzheng-jieguo :deep(.el-alert__content) {
  width: 100%;
}

.yanzheng-xinxi {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.8;
  word-break: break-all;
}
</style>
